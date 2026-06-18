import { BadRequestException, ConflictException, Injectable, InternalServerErrorException, Logger, NotFoundException, } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BillingService } from '../billing/billing.service';
import { RequestDeletionDto } from './dto/request-deletion.dto';
const GRACE_PERIOD_DAYS = 14;
@Injectable()
export class AccountDeletionService {
    private readonly logger = new Logger(AccountDeletionService.name);
    constructor(private readonly prisma: PrismaService, private readonly billing: BillingService) { }
    async requestDeletion(userId: string, dto: RequestDeletionDto, ipAddress?: string, userAgent?: string): Promise<{
        scheduledAt: Date;
        billingSyncPending?: boolean;
    }> {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                email: true,
                anonymizedAt: true,
            },
        });
        if (!user) {
            throw new NotFoundException('Usuário não encontrado');
        }
        if (user.anonymizedAt) {
            throw new BadRequestException('Conta já foi anonimizada');
        }
        if (user.email.toLowerCase() !== dto.confirmEmail.trim().toLowerCase()) {
            throw new BadRequestException('O email de confirmação não corresponde ao email da conta');
        }
        const now = new Date();
        const scheduledAt = new Date(now.getTime() + GRACE_PERIOD_DAYS * 24 * 60 * 60 * 1000);
        const claimResult = await this.prisma.$transaction(async (tx) => {
            const claim = await tx.user.updateMany({
                where: {
                    id: userId,
                    deletionRequestedAt: null,
                    anonymizedAt: null,
                    billingRestorePending: false,
                },
                data: {
                    deletionRequestedAt: now,
                    deletionScheduledAt: scheduledAt,
                    billingCancelPending: true,
                },
            });
            if (claim.count === 0) {
                const current = await tx.user.findUnique({
                    where: { id: userId },
                    select: {
                        deletionScheduledAt: true,
                        billingRestorePending: true,
                        billingCancelPending: true,
                    },
                });
                return {
                    claimed: false as const,
                    existingScheduledAt: current?.deletionScheduledAt ?? null,
                    billingRestorePending: current?.billingRestorePending ?? false,
                    billingCancelPending: current?.billingCancelPending ?? false,
                };
            }
            await tx.accountDeletionAudit.create({
                data: {
                    userId,
                    action: 'requested',
                    reason: dto.reason ?? null,
                    ipAddress: ipAddress ?? null,
                    userAgent: userAgent ?? null,
                },
            });
            return { claimed: true as const };
        });
        if (!claimResult.claimed) {
            if (claimResult.billingRestorePending) {
                throw new ConflictException('Uma operação de cancelamento de exclusão está em andamento. Aguarde e tente novamente.');
            }
            if (claimResult.existingScheduledAt) {
                this.logger.log(`requestDeletion idempotent replay for user ${userId}; returning already-scheduled ${claimResult.existingScheduledAt.toISOString()} (billingCancelPending=${claimResult.billingCancelPending})`);
                return claimResult.billingCancelPending
                    ? {
                        scheduledAt: claimResult.existingScheduledAt,
                        billingSyncPending: true,
                    }
                    : { scheduledAt: claimResult.existingScheduledAt };
            }
            this.logger.error(`requestDeletion claim.count=0 with no existing deletion and no restore pending for user ${userId}`);
            throw new InternalServerErrorException('Falha inesperada ao registrar a solicitação de exclusão.');
        }
        let stripeResult: Awaited<ReturnType<typeof this.billing.setCancelAtPeriodEnd>> | null = null;
        let billingSyncPending = false;
        try {
            stripeResult = await this.billing.setCancelAtPeriodEnd(userId, true);
        }
        catch (error: any) {
            billingSyncPending = true;
            this.logger.error(`Stripe cancel_at_period_end=true failed post-commit for user ${userId} — reconciler will retry: ${String(error?.message || error)}`);
        }
        if (stripeResult) {
            try {
                await this.prisma.user.updateMany({
                    where: { id: userId, billingCancelPending: true },
                    data: { billingCancelPending: false },
                });
            }
            catch (error: any) {
                this.logger.error(`Failed to clear billingCancelPending for user ${userId} after successful Stripe mutation; reconciler will clean up: ${String(error?.message || error)}`);
            }
        }
        this.logger.log(`Account deletion requested by user ${userId}; scheduled for ${scheduledAt.toISOString()} (Stripe=${stripeResult?.reason ?? 'pending'})`);
        return billingSyncPending
            ? { scheduledAt, billingSyncPending: true }
            : { scheduledAt };
    }
    async cancelDeletion(userId: string, ipAddress?: string, userAgent?: string): Promise<{
        success: true;
        subscriptionPermanentlyLost?: boolean;
    }> {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                deletionRequestedAt: true,
                deletionScheduledAt: true,
                anonymizedAt: true,
                finalizationStartedAt: true,
                billingCancelPending: true,
            },
        });
        if (!user) {
            throw new NotFoundException('Usuário não encontrado');
        }
        if (user.anonymizedAt) {
            throw new BadRequestException('Conta já foi anonimizada e não pode ser reativada');
        }
        if (!user.deletionRequestedAt) {
            throw new BadRequestException('Nenhuma solicitação de exclusão pendente para esta conta');
        }
        if (user.deletionScheduledAt &&
            user.deletionScheduledAt.getTime() <= Date.now()) {
            throw new ConflictException('O prazo de 14 dias para cancelar a exclusão já expirou. A conta será anonimizada em breve.');
        }
        const originalRequestedAt = user.deletionRequestedAt;
        const originalScheduledAt = user.deletionScheduledAt;
        const originalBillingCancelPending = user.billingCancelPending;
        const nowForClaim = new Date();
        const result = await this.prisma.user.updateMany({
            where: {
                id: userId,
                finalizationStartedAt: null,
                anonymizedAt: null,
                deletionRequestedAt: { not: null },
                deletionScheduledAt: { gt: nowForClaim },
            },
            data: {
                deletionRequestedAt: null,
                deletionScheduledAt: null,
                billingCancelPending: false,
                billingRestorePending: true,
            },
        });
        if (result.count === 0) {
            throw new ConflictException('A finalização desta exclusão já foi iniciada e não pode mais ser cancelada');
        }
        let subscriptionPermanentlyLost = false;
        try {
            const restoreResult = await this.billing.setCancelAtPeriodEnd(userId, false);
            if (restoreResult.reason === 'already_gone') {
                subscriptionPermanentlyLost = true;
                this.logger.warn(`cancelDeletion for user ${userId}: subscription was permanently lost during grace period (Stripe resource_missing). Account preserved; user must re-subscribe.`);
            }
        }
        catch (error: any) {
            this.logger.error(`Stripe restore failed for user ${userId} — rolling back DB release to original timestamps: ${String(error?.message || error)}`);
            const rollback = await this.prisma.user.updateMany({
                where: {
                    id: userId,
                    anonymizedAt: null,
                    finalizationStartedAt: null,
                    deletionRequestedAt: null,
                },
                data: {
                    deletionRequestedAt: originalRequestedAt,
                    deletionScheduledAt: originalScheduledAt,
                    billingRestorePending: false,
                    billingCancelPending: originalBillingCancelPending,
                },
            });
            if (rollback.count === 0) {
                this.logger.error(`CRITICAL: cancelDeletion rollback failed for user ${userId}. DB shows no pending deletion, but Stripe still has cancel_at_period_end=true. Manual reconciliation required.`);
            }
            throw new InternalServerErrorException('Não foi possível restaurar sua assinatura junto ao provedor de pagamento. Tente novamente em instantes.');
        }
        let billingResyncPending = false;
        try {
            await this.billing.reconcileFromStripe(userId, {
                throwOnFailure: true,
            });
        }
        catch (error: any) {
            billingResyncPending = true;
            this.logger.error(`reconcileFromStripe failed during cancelDeletion for user ${userId}; leaving billingRestorePending=true for reconciler: ${String(error?.message || error)}`);
        }
        if (!billingResyncPending) {
            try {
                await this.prisma.user.updateMany({
                    where: { id: userId, billingRestorePending: true },
                    data: { billingRestorePending: false },
                });
            }
            catch (error: any) {
                this.logger.error(`Failed to clear billingRestorePending for user ${userId} after successful Stripe restore; reconciler will clean up on next tick: ${String(error?.message || error)}`);
            }
        }
        await this.prisma.accountDeletionAudit.create({
            data: {
                userId,
                action: 'cancelled',
                ipAddress: ipAddress ?? null,
                userAgent: userAgent ?? null,
            },
        });
        this.logger.log(`Account deletion cancelled by user ${userId}${subscriptionPermanentlyLost ? ' (subscription lost during grace)' : ''}${billingResyncPending ? ' (billing resync pending)' : ''}`);
        return subscriptionPermanentlyLost
            ? { success: true, subscriptionPermanentlyLost: true }
            : { success: true };
    }
}
