import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { AnonymizerService } from './anonymizer.service';
import { BillingService } from '../billing/billing.service';
const STALE_LEASE_MINUTES = 30;
@Injectable()
export class DeletionCronService {
    private readonly logger = new Logger(DeletionCronService.name);
    private running = false;
    constructor(private readonly prisma: PrismaService, private readonly anonymizer: AnonymizerService, private readonly billing: BillingService) { }
    @Cron(CronExpression.EVERY_10_MINUTES)
    async finalizePendingDeletions(): Promise<void> {
        if (this.running)
            return;
        this.running = true;
        const now = new Date();
        let processed = 0;
        let failed = 0;
        try {
            const staleThreshold = new Date(now.getTime() - STALE_LEASE_MINUTES * 60 * 1000);
            const users = await this.prisma.user.findMany({
                where: {
                    deletionScheduledAt: { lte: now },
                    anonymizedAt: null,
                    OR: [
                        { finalizationStartedAt: null },
                        { finalizationStartedAt: { lt: staleThreshold } },
                    ],
                },
                select: { id: true },
            });
            if (users.length === 0) {
                this.logger.debug('No pending account deletions to finalize');
                return;
            }
            this.logger.log(`Finalizing ${users.length} pending account deletion(s)`);
            for (const { id: userId } of users) {
                try {
                    const claim = await this.prisma.user.updateMany({
                        where: {
                            id: userId,
                            deletionRequestedAt: { not: null },
                            deletionScheduledAt: { lte: now },
                            anonymizedAt: null,
                            OR: [
                                { finalizationStartedAt: null },
                                { finalizationStartedAt: { lt: staleThreshold } },
                            ],
                        },
                        data: { finalizationStartedAt: now },
                    });
                    if (claim.count === 0) {
                        this.logger.log(`Skipping user ${userId}: deletion was cancelled or already claimed between snapshot and finalization`);
                        continue;
                    }
                    const billing = await this.prisma.userBilling.findUnique({
                        where: { id: userId },
                        select: {
                            stripeSubscriptionId: true,
                            stripeCustomerId: true,
                            planStatus: true,
                        },
                    });
                    const hasBillingHandle = !!billing?.stripeSubscriptionId || !!billing?.stripeCustomerId;
                    if (hasBillingHandle) {
                        let cancelResult: {
                            cancelled: boolean;
                            subscriptionId?: string;
                        };
                        try {
                            cancelResult =
                                await this.billing.cancelSubscriptionImmediately(userId);
                        }
                        catch (billingError: any) {
                            this.logger.error(`Stripe cancel threw for user ${userId} — releasing lock and retrying next run: ${String(billingError?.message || billingError)}`);
                            await this.prisma.user.updateMany({
                                where: { id: userId, finalizationStartedAt: now },
                                data: { finalizationStartedAt: null },
                            });
                            failed += 1;
                            continue;
                        }
                        if (!cancelResult.cancelled) {
                            this.logger.error(`Refusing to anonymize user ${userId}: Stripe cancellation unverified ` +
                                `(cancelResult=${JSON.stringify(cancelResult)}, billing=${JSON.stringify({
                                    stripeSubscriptionId: billing?.stripeSubscriptionId ?? null,
                                    stripeCustomerId: billing?.stripeCustomerId ?? null,
                                })}). Releasing lock; will retry next run.`);
                            await this.prisma.user.updateMany({
                                where: { id: userId, finalizationStartedAt: now },
                                data: { finalizationStartedAt: null },
                            });
                            failed += 1;
                            continue;
                        }
                    }
                    const anonymizeResult = await this.anonymizer.anonymize(userId);
                    if (!anonymizeResult.anonymized) {
                        this.logger.warn(`Anonymize short-circuited unexpectedly for user ${userId} after claim succeeded`);
                        continue;
                    }
                    await this.prisma.accountDeletionAudit.create({
                        data: {
                            userId,
                            action: 'finalized',
                        },
                    });
                    processed += 1;
                }
                catch (error: any) {
                    failed += 1;
                    this.logger.error(`Failed to finalize deletion for user ${userId}: ${String(error?.message || error)}`, error?.stack);
                    try {
                        await this.prisma.user.updateMany({
                            where: { id: userId, finalizationStartedAt: now },
                            data: { finalizationStartedAt: null },
                        });
                    }
                    catch (releaseError: any) {
                        this.logger.error(`Failed to release finalization lock for user ${userId}: ${String(releaseError?.message || releaseError)}`);
                    }
                }
            }
            this.logger.log(`Account deletion finalization complete — processed=${processed}, failed=${failed}`);
        }
        catch (error: any) {
            this.logger.error(`Account deletion cron job failed: ${String(error?.message || error)}`, error?.stack);
        }
        finally {
            this.running = false;
        }
    }
    @Cron(CronExpression.EVERY_10_MINUTES)
    async reconcileOrphanedPhotos(): Promise<void> {
        try {
            const result = await this.anonymizer.reconcileOrphanedPhotos();
            if (result.attempted > 0) {
                this.logger.log(`Orphaned-photo reconciliation: attempted=${result.attempted}, cleared=${result.cleared}`);
            }
        }
        catch (error: any) {
            this.logger.error(`Orphaned-photo reconciliation errored: ${String(error?.message || error)}`);
        }
    }
    @Cron(CronExpression.EVERY_10_MINUTES)
    async reconcileBillingCancels(): Promise<void> {
        const users = await this.prisma.user.findMany({
            where: {
                billingCancelPending: true,
                anonymizedAt: null,
                deletionRequestedAt: { not: null },
            },
            select: { id: true },
        });
        if (users.length === 0)
            return;
        this.logger.log(`Reconciling ${users.length} pending billing cancel(s) after requestDeletion`);
        for (const { id: userId } of users) {
            try {
                const outcome = await this.prisma.$transaction(async (tx) => {
                    const claim = await tx.user.updateMany({
                        where: {
                            id: userId,
                            billingCancelPending: true,
                            deletionRequestedAt: { not: null },
                            anonymizedAt: null,
                        },
                        data: { billingCancelPending: false },
                    });
                    if (claim.count === 0)
                        return { skipped: true as const };
                    const result = await this.billing.setCancelAtPeriodEnd(userId, true);
                    return { skipped: false as const, reason: result.reason };
                }, { timeout: 30000 });
                if (outcome.skipped) {
                    this.logger.log(`Skipping billing cancel retry for user ${userId}: state changed since snapshot`);
                }
                else {
                    this.logger.log(`Successfully reconciled billing cancel for user ${userId} (${outcome.reason})`);
                }
            }
            catch (error: any) {
                this.logger.error(`Billing cancel retry failed for user ${userId} (will retry next run): ${String(error?.message || error)}`);
            }
        }
    }
    @Cron(CronExpression.EVERY_10_MINUTES)
    async reconcileBillingRestores(): Promise<void> {
        const users = await this.prisma.user.findMany({
            where: {
                billingRestorePending: true,
                anonymizedAt: null,
            },
            select: { id: true },
        });
        if (users.length === 0)
            return;
        this.logger.log(`Reconciling ${users.length} pending billing restore(s) after cancelDeletion`);
        for (const { id: userId } of users) {
            let restored: {
                skipped: boolean;
                reason?: string;
            } | null = null;
            try {
                restored = await this.prisma.$transaction(async (tx) => {
                    const claim = await tx.user.updateMany({
                        where: {
                            id: userId,
                            billingRestorePending: true,
                            deletionRequestedAt: null,
                            anonymizedAt: null,
                        },
                        data: { updatedAt: new Date() },
                    });
                    if (claim.count === 0)
                        return { skipped: true };
                    const result = await this.billing.setCancelAtPeriodEnd(userId, false);
                    return { skipped: false, reason: result.reason };
                }, { timeout: 30000 });
            }
            catch (error: any) {
                this.logger.error(`Billing restore retry failed for user ${userId} (will retry next run): ${String(error?.message || error)}`);
                continue;
            }
            if (restored.skipped) {
                this.logger.log(`Skipping billing restore retry for user ${userId}: state changed since snapshot`);
                continue;
            }
            try {
                await this.billing.reconcileFromStripe(userId, {
                    throwOnFailure: true,
                });
            }
            catch (error: any) {
                this.logger.error(`Billing resync from Stripe failed for user ${userId} (will retry next run): ${String(error?.message || error)}`);
                continue;
            }
            await this.prisma.user.updateMany({
                where: { id: userId, billingRestorePending: true },
                data: { billingRestorePending: false },
            });
            if (restored.reason === 'already_gone') {
                this.logger.warn(`Reconciler: user ${userId} lost their subscription during grace (already_gone). Flag cleared; user must re-subscribe.`);
            }
            else {
                this.logger.log(`Successfully reconciled billing restore + resync for user ${userId} (${restored.reason})`);
            }
        }
    }
}
