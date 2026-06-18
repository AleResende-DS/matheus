import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { TrialService } from './services/trial.service';
import { BillingAuditService } from './services/billing-audit.service';
import { BillingInterval, PlanStatus, TrialPhase } from './billing.constants';
import { BILLING_CONSTANTS, STRIPE_PRICE_ENV_KEYS, REFERRAL_COUPON_ID } from './billing.constants';
import { BillingStatusResponseDto, PriceInfoDto } from './dto';
import { ReferralService } from '../referral/referral.service';
import Stripe from 'stripe';
@Injectable()
export class BillingService {
    private readonly logger = new Logger(BillingService.name);
    private stripe: Stripe | null = null;
    constructor(private configService: ConfigService, private prisma: PrismaService, private trialService: TrialService, private auditService: BillingAuditService, private referralService: ReferralService) {
        const secretKey = this.configService.get<string>('STRIPE_SECRET_KEY');
        if (secretKey) {
            this.stripe = new Stripe(secretKey);
        }
    }
    async createCheckoutSession(userId: string, returnUrl: string, interval: BillingInterval = 'MONTHLY', ipAddress?: string) {
        if (!this.stripe) {
            throw new BadRequestException('Stripe not configured');
        }
        const billing = await this.prisma.userBilling.findUnique({
            where: { id: userId },
            include: { user: { select: { name: true } } },
        });
        if (!billing) {
            throw new BadRequestException('User billing record not found');
        }
        let customerId = billing.stripeCustomerId;
        if (!customerId) {
            const customer = await this.stripe.customers.create({
                name: billing.user.name,
                metadata: { userId },
                tax_id_data: billing.taxId && billing.taxIdType ? [
                    {
                        type: billing.taxIdType === 'CPF' ? 'br_cpf' as const : 'br_cnpj' as const,
                        value: billing.taxId,
                    },
                ] : undefined,
            });
            customerId = customer.id;
            await this.prisma.userBilling.update({
                where: { id: userId },
                data: { stripeCustomerId: customerId },
            });
        }
        const priceId = this.getPriceId(interval);
        if (!priceId) {
            throw new BadRequestException('Price not configured');
        }
        const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [
            { price: priceId, quantity: 1 },
        ];
        const isTrialEligible = billing.trialPhase === 'PHASE_1' && !billing.stripeSubscriptionId;
        const subscriptionData: Stripe.Checkout.SessionCreateParams.SubscriptionData = {
            metadata: { userId },
        };
        if (isTrialEligible) {
            subscriptionData.trial_period_days = BILLING_CONSTANTS.TRIAL_PHASE_2_DAYS;
        }
        const hasReferral = await this.referralService.getPendingReferralForUser(userId);
        const session = await this.stripe.checkout.sessions.create({
            customer: customerId,
            mode: 'subscription',
            payment_method_types: ['card'],
            line_items: lineItems,
            subscription_data: subscriptionData,
            success_url: `${returnUrl}?success=true&session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${returnUrl}?canceled=true`,
            metadata: {
                userId,
                trialApplied: isTrialEligible ? 'true' : 'false',
            },
            locale: 'pt-BR',
            ...(hasReferral
                ? { discounts: [{ coupon: REFERRAL_COUPON_ID }] }
                : { allow_promotion_codes: true }),
        });
        await this.auditService.log(userId, 'CHECKOUT_STARTED', {
            interval,
            sessionId: session.id,
            trialApplied: isTrialEligible,
            referralCouponApplied: hasReferral,
        }, userId, ipAddress);
        this.logger.log(`Checkout session created for user ${userId}: ${session.id}`);
        return {
            url: session.url,
            sessionId: session.id,
        };
    }
    async createPortalSession(userId: string, returnUrl: string, ipAddress?: string) {
        if (!this.stripe) {
            throw new BadRequestException('Stripe not configured');
        }
        const billing = await this.prisma.userBilling.findUnique({
            where: { id: userId },
        });
        if (!billing?.stripeCustomerId) {
            throw new BadRequestException('No billing account found');
        }
        const session = await this.stripe.billingPortal.sessions.create({
            customer: billing.stripeCustomerId,
            return_url: returnUrl,
        });
        await this.auditService.log(userId, 'PORTAL_ACCESSED', {
            returnUrl,
        }, userId, ipAddress);
        return { url: session.url };
    }
    async getBillingStatus(userId: string): Promise<BillingStatusResponseDto> {
        const billingSelect = {
            planStatus: true,
            billingInterval: true,
            trialPhase: true,
            trialConsultationsUsed: true,
            trialPhase2StartsAt: true,
            stripeCustomerId: true,
            stripeSubscriptionId: true,
            subscriptionEndsAt: true,
            cancelledAt: true,
            complimentaryExpiresAt: true,
        } as const;
        let billing = await this.prisma.userBilling.findUnique({
            where: { id: userId },
            select: billingSelect,
        });
        if (!billing) {
            billing = await this.prisma.userBilling.create({
                data: { id: userId },
                select: billingSelect,
            });
        }
        if (billing.planStatus === 'COMPLIMENTARY' && billing.complimentaryExpiresAt) {
            if (new Date() > billing.complimentaryExpiresAt) {
                await this.prisma.userBilling.update({
                    where: { id: userId },
                    data: {
                        planStatus: 'TRIAL',
                        trialPhase: 'PHASE_1',
                        complimentaryExpiresAt: null,
                    },
                });
                await this.auditService.log(userId, 'COMPLIMENTARY_EXPIRED', {}, userId);
                billing = {
                    ...billing,
                    planStatus: 'TRIAL' as PlanStatus,
                    trialPhase: 'PHASE_1' as TrialPhase,
                    complimentaryExpiresAt: null,
                };
            }
        }
        let nextBillingDate: string | null = null;
        let estimatedAmount = 0;
        let pendingIntervalChange: {
            interval: BillingInterval;
            effectiveAt: string;
        } | null = null;
        let currentInterval: BillingInterval | null = billing.billingInterval;
        let effectivePlanStatus: PlanStatus = billing.planStatus;
        let effectiveTrialPhase: TrialPhase = billing.trialPhase;
        let effectiveTrialPhase2StartsAt: Date | null = billing.trialPhase2StartsAt;
        if (this.stripe && billing.stripeSubscriptionId) {
            try {
                const subscription = await this.stripe.subscriptions.retrieve(billing.stripeSubscriptionId);
                effectivePlanStatus = this.mapStripeStatusToPlanStatus(subscription.status);
                if (subscription.status === 'trialing') {
                    effectiveTrialPhase = 'PHASE_2';
                    effectiveTrialPhase2StartsAt = subscription.trial_start
                        ? new Date(subscription.trial_start * 1000)
                        : effectiveTrialPhase2StartsAt ?? new Date();
                }
                else if (effectiveTrialPhase === 'PHASE_2') {
                    effectiveTrialPhase = 'NONE';
                    effectiveTrialPhase2StartsAt = null;
                }
                const subItem = subscription.items?.data?.[0];
                if (subItem?.price && typeof subItem.price !== 'string') {
                    currentInterval = this.getIntervalFromStripePrice(subItem.price) ?? currentInterval;
                }
                if (subscription.current_period_end) {
                    nextBillingDate = new Date(subscription.current_period_end * 1000).toISOString();
                }
                try {
                    const upcomingInvoice = await this.stripe.invoices.retrieveUpcoming({
                        subscription: billing.stripeSubscriptionId,
                    });
                    estimatedAmount = upcomingInvoice.amount_due;
                }
                catch {
                }
                try {
                    const schedule = await this.getActiveScheduleForSubscription(subscription);
                    if (schedule?.phases?.length) {
                        const now = Math.floor(Date.now() / 1000);
                        const futurePhase = schedule.phases.find((phase) => phase.start_date && phase.start_date > now);
                        if (futurePhase?.items?.length) {
                            const scheduledPriceId = typeof futurePhase.items[0].price === 'string'
                                ? futurePhase.items[0].price
                                : futurePhase.items[0].price?.id;
                            const scheduledInterval = this.getIntervalFromPriceId(scheduledPriceId);
                            if (scheduledInterval && scheduledInterval !== currentInterval) {
                                pendingIntervalChange = {
                                    interval: scheduledInterval,
                                    effectiveAt: new Date(futurePhase.start_date * 1000).toISOString(),
                                };
                            }
                        }
                    }
                }
                catch {
                }
            }
            catch (error) {
                this.logger.warn(`Failed to fetch subscription details: ${error}`);
            }
        }
        const syncData: Record<string, unknown> = {};
        if (billing.planStatus !== effectivePlanStatus)
            syncData.planStatus = effectivePlanStatus;
        if (billing.trialPhase !== effectiveTrialPhase)
            syncData.trialPhase = effectiveTrialPhase;
        if (currentInterval && billing.billingInterval !== currentInterval)
            syncData.billingInterval = currentInterval;
        const hasLocalP2 = !!billing.trialPhase2StartsAt;
        const hasEffectiveP2 = !!effectiveTrialPhase2StartsAt;
        if (hasLocalP2 !== hasEffectiveP2 ||
            (hasLocalP2 && hasEffectiveP2 && billing.trialPhase2StartsAt!.getTime() !== effectiveTrialPhase2StartsAt!.getTime())) {
            syncData.trialPhase2StartsAt = effectiveTrialPhase2StartsAt;
        }
        if (Object.keys(syncData).length > 0) {
            try {
                await this.prisma.userBilling.update({
                    where: { id: userId },
                    data: syncData,
                });
            }
            catch (syncError) {
                this.logger.warn(`Failed to sync billing status for user ${userId}: ${syncError}`);
            }
        }
        const trialStatus = await this.trialService.getTrialStatus(userId);
        const isReadOnly = effectivePlanStatus !== 'ACTIVE' &&
            effectivePlanStatus !== 'TRIAL' &&
            effectivePlanStatus !== 'COMPLIMENTARY';
        return {
            trial: {
                phase: trialStatus.phase,
                consultationsUsed: trialStatus.consultationsUsed,
                consultationsLimit: BILLING_CONSTANTS.TRIAL_PHASE_1_CONSULTATIONS,
                daysRemainingPhase2: trialStatus.daysRemainingPhase2,
                isBlocked: trialStatus.isBlocked,
                showWarning: trialStatus.showWarning,
            },
            plan: {
                interval: currentInterval,
                status: effectivePlanStatus,
            },
            billing: {
                nextBillingDate,
                estimatedAmount,
                currency: 'BRL',
            },
            prices: this.getPriceList(),
            pendingIntervalChange,
            canCreateConsultation: trialStatus.canCreateConsultation,
            isReadOnly,
            complimentaryExpiresAt: billing.complimentaryExpiresAt?.toISOString() ?? null,
        };
    }
    async changeBillingInterval(userId: string, interval: BillingInterval, ipAddress?: string): Promise<{
        success: boolean;
        scheduled: boolean;
        effectiveAt?: string;
    }> {
        if (!this.stripe) {
            throw new BadRequestException('Stripe not configured');
        }
        const billing = await this.prisma.userBilling.findUnique({
            where: { id: userId },
            select: {
                stripeSubscriptionId: true,
                billingInterval: true,
                planStatus: true,
            },
        });
        if (!billing?.stripeSubscriptionId) {
            throw new BadRequestException('No subscription to update');
        }
        if (billing.planStatus !== 'ACTIVE' && billing.planStatus !== 'TRIAL') {
            throw new BadRequestException('Cannot update inactive subscription');
        }
        const subscription = await this.stripe.subscriptions.retrieve(billing.stripeSubscriptionId);
        const subItem = subscription.items.data[0];
        if (!subItem) {
            throw new BadRequestException('Subscription item not found');
        }
        const currentInterval = this.getIntervalFromStripePrice(subItem.price && typeof subItem.price !== 'string' ? subItem.price : null) ??
            billing.billingInterval ??
            'MONTHLY';
        if (currentInterval === interval) {
            return { success: true, scheduled: false };
        }
        const newPriceId = this.getPriceId(interval);
        if (!newPriceId) {
            throw new BadRequestException('Price not configured');
        }
        const isTrialing = subscription.status === 'trialing';
        await this.auditService.log(userId, 'INTERVAL_CHANGE_REQUESTED', {
            from: currentInterval,
            to: interval,
        }, userId, ipAddress);
        const items: Stripe.SubscriptionUpdateParams.Item[] = [
            { id: subItem.id, price: newPriceId, quantity: 1 },
        ];
        if (isTrialing) {
            const existingSchedule = await this.getActiveScheduleForSubscription(subscription);
            if (existingSchedule) {
                try {
                    await this.stripe.subscriptionSchedules.release(existingSchedule.id);
                }
                catch { }
            }
            await this.stripe.subscriptions.update(subscription.id, {
                items,
                proration_behavior: 'none',
                metadata: { userId },
            });
            await this.prisma.userBilling.update({
                where: { id: userId },
                data: { billingInterval: interval },
            });
            return { success: true, scheduled: false };
        }
        const isDowngrade = currentInterval === 'YEARLY' && interval === 'MONTHLY';
        if (isDowngrade) {
            let schedule = await this.getActiveScheduleForSubscription(subscription);
            if (!schedule) {
                schedule = await this.stripe.subscriptionSchedules.create({
                    from_subscription: subscription.id,
                });
            }
            const currentPhaseItems = subscription.items.data.map((item) => {
                const priceId = typeof item.price === 'string' ? item.price : item.price.id;
                return { price: priceId, quantity: item.quantity ?? 1 };
            });
            const periodStart = subscription.current_period_start;
            const periodEnd = subscription.current_period_end;
            const schedulePhaseStart = schedule?.phases?.[0]?.start_date ?? periodStart;
            const schedulePhaseEnd = schedule?.phases?.[0]?.end_date ?? periodEnd;
            await this.stripe.subscriptionSchedules.update(schedule.id, {
                end_behavior: 'release',
                phases: [
                    {
                        start_date: schedulePhaseStart,
                        end_date: schedulePhaseEnd,
                        items: currentPhaseItems,
                        proration_behavior: 'none',
                    },
                    {
                        start_date: periodEnd,
                        items: [{ price: newPriceId, quantity: 1 }],
                        proration_behavior: 'none',
                    },
                ],
                metadata: { userId, interval },
            });
            await this.auditService.log(userId, 'INTERVAL_CHANGE_SCHEDULED', {
                from: currentInterval,
                to: interval,
                effectiveAt: new Date(periodEnd * 1000).toISOString(),
            }, userId, ipAddress);
            return {
                success: true,
                scheduled: true,
                effectiveAt: new Date(periodEnd * 1000).toISOString(),
            };
        }
        const existingSchedule = await this.getActiveScheduleForSubscription(subscription);
        if (existingSchedule) {
            try {
                await this.stripe.subscriptionSchedules.release(existingSchedule.id);
            }
            catch { }
        }
        await this.stripe.subscriptions.update(subscription.id, {
            items,
            proration_behavior: 'create_prorations',
            metadata: { userId },
        });
        await this.prisma.userBilling.update({
            where: { id: userId },
            data: { billingInterval: interval },
        });
        return { success: true, scheduled: false };
    }
    private getPriceId(interval: BillingInterval): string | undefined {
        const envKey = STRIPE_PRICE_ENV_KEYS[interval];
        return envKey ? this.configService.get<string>(envKey) : undefined;
    }
    private getIntervalFromStripePrice(price: Stripe.Price | null | undefined): BillingInterval | null {
        const interval = price?.recurring?.interval;
        if (interval === 'year')
            return 'YEARLY';
        if (interval === 'month')
            return 'MONTHLY';
        return null;
    }
    private getIntervalFromPriceId(priceId: string | null | undefined): BillingInterval | null {
        if (!priceId)
            return null;
        const monthlyId = this.configService.get<string>(STRIPE_PRICE_ENV_KEYS.MONTHLY);
        const yearlyId = this.configService.get<string>(STRIPE_PRICE_ENV_KEYS.YEARLY);
        if (priceId === monthlyId)
            return 'MONTHLY';
        if (priceId === yearlyId)
            return 'YEARLY';
        return null;
    }
    private mapStripeStatusToPlanStatus(status: Stripe.Subscription.Status): PlanStatus {
        switch (status) {
            case 'trialing': return 'TRIAL';
            case 'active': return 'ACTIVE';
            case 'past_due': return 'PAST_DUE';
            case 'canceled': return 'CANCELLED';
            default: return 'INACTIVE';
        }
    }
    private async getActiveScheduleForSubscription(subscription: Stripe.Subscription): Promise<Stripe.SubscriptionSchedule | null> {
        if (!this.stripe)
            return null;
        const scheduleRef = (subscription as any).schedule;
        const scheduleId = typeof scheduleRef === 'string' ? scheduleRef : scheduleRef?.id;
        if (!scheduleId)
            return null;
        try {
            const schedule = await this.stripe.subscriptionSchedules.retrieve(scheduleId);
            if (['released', 'canceled', 'completed'].includes(schedule.status))
                return null;
            return schedule;
        }
        catch {
            return null;
        }
    }
    private getPriceList(): PriceInfoDto[] {
        return [
            { interval: 'MONTHLY', price: BILLING_CONSTANTS.PRICE_MONTHLY * 100 },
            { interval: 'YEARLY', price: BILLING_CONSTANTS.PRICE_YEARLY * 100 },
        ];
    }
    isStripeConfigured(): boolean {
        return this.stripe !== null;
    }
    async cancelSubscriptionImmediately(userId: string, ipAddress?: string): Promise<{
        cancelled: boolean;
        subscriptionId?: string;
    }> {
        const billing = await this.prisma.userBilling.findUnique({
            where: { id: userId },
            select: { stripeCustomerId: true, stripeSubscriptionId: true },
        });
        if (!billing?.stripeSubscriptionId && !billing?.stripeCustomerId) {
            return { cancelled: false };
        }
        if (!this.stripe) {
            const msg = `Stripe client not configured; cannot cancel subscription for user ${userId} (billing handle: ${JSON.stringify({
                stripeSubscriptionId: billing.stripeSubscriptionId,
                stripeCustomerId: billing.stripeCustomerId,
            })})`;
            this.logger.error(msg);
            throw new Error(msg);
        }
        const idsToCancel = new Set<string>();
        if (billing.stripeSubscriptionId) {
            idsToCancel.add(billing.stripeSubscriptionId);
        }
        if (billing.stripeCustomerId) {
            try {
                const list = await this.stripe.subscriptions.list({
                    customer: billing.stripeCustomerId,
                    status: 'all',
                    limit: 100,
                });
                for (const sub of list.data) {
                    if (sub.status !== 'canceled' && sub.status !== 'incomplete_expired') {
                        idsToCancel.add(sub.id);
                    }
                }
            }
            catch (listError: any) {
                this.logger.error(`Failed to enumerate Stripe subscriptions for customer ${billing.stripeCustomerId} (user ${userId}): ${String(listError?.message || listError)}`);
                throw listError;
            }
        }
        let anyCancelled = false;
        for (const subId of idsToCancel) {
            try {
                await this.stripe.subscriptions.cancel(subId);
                anyCancelled = true;
            }
            catch (error: any) {
                const code = error?.code ?? error?.raw?.code;
                if (code === 'resource_missing') {
                    continue;
                }
                this.logger.error(`Failed to cancel subscription ${subId} for user ${userId}: ${String(error?.message || error)}`);
                throw error;
            }
        }
        await this.prisma.userBilling.update({
            where: { id: userId },
            data: {
                planStatus: 'CANCELLED',
                cancelledAt: new Date(),
            },
        });
        await this.auditService.log(userId, 'SUBSCRIPTION_CANCELLED', {
            reason: 'account_deletion_requested',
            subscriptionIds: Array.from(idsToCancel),
            anyCancelled,
        }, userId, ipAddress);
        return {
            cancelled: true,
            subscriptionId: billing.stripeSubscriptionId ?? undefined,
        };
    }
    async reconcileFromStripe(userId: string, opts: {
        throwOnFailure?: boolean;
    } = {}): Promise<void> {
        const billing = await this.prisma.userBilling.findUnique({
            where: { id: userId },
            select: { stripeCustomerId: true, stripeSubscriptionId: true },
        });
        if (!billing?.stripeCustomerId || !this.stripe) {
            return;
        }
        try {
            const list = await this.stripe.subscriptions.list({
                customer: billing.stripeCustomerId,
                status: 'all',
                limit: 100,
            });
            const priority: Record<string, number> = {
                active: 0,
                trialing: 1,
                past_due: 2,
                unpaid: 3,
                incomplete: 4,
                canceled: 5,
                incomplete_expired: 6,
            };
            const sorted = [...list.data].sort((a, b) => {
                const pa = priority[a.status] ?? 10;
                const pb = priority[b.status] ?? 10;
                if (pa !== pb)
                    return pa - pb;
                return (b.created ?? 0) - (a.created ?? 0);
            });
            const sub = sorted[0] ?? null;
            const planStatus: PlanStatus = sub
                ? this.mapStripeStatusToPlanStatus(sub.status)
                : 'CANCELLED';
            const priceItem = sub?.items?.data?.[0]?.price;
            const recurringInterval = priceItem && typeof priceItem !== 'string'
                ? priceItem.recurring?.interval
                : null;
            const interval: BillingInterval | null = recurringInterval === 'year'
                ? 'YEARLY'
                : recurringInterval === 'month'
                    ? 'MONTHLY'
                    : null;
            await this.prisma.userBilling.update({
                where: { id: userId },
                data: {
                    stripeSubscriptionId: sub?.id ?? null,
                    planStatus,
                    ...(interval ? { billingInterval: interval } : {}),
                    cancelledAt: sub?.status === 'canceled' && sub.canceled_at
                        ? new Date(sub.canceled_at * 1000)
                        : null,
                    subscriptionEndsAt: sub?.cancel_at_period_end && sub.current_period_end
                        ? new Date(sub.current_period_end * 1000)
                        : null,
                },
            });
            this.logger.log(`Reconciled userBilling for user ${userId} from Stripe: sub=${sub?.id ?? 'none'}, status=${planStatus}`);
        }
        catch (error: any) {
            this.logger.error(`Failed to reconcile userBilling from Stripe for user ${userId}: ${String(error?.message || error)}`);
            if (opts.throwOnFailure)
                throw error;
        }
    }
    async setCancelAtPeriodEnd(userId: string, cancelAtPeriodEnd: boolean): Promise<{
        ok: true;
        reason: 'no_subscription';
    } | {
        ok: true;
        reason: 'updated';
        subscriptionId: string;
    } | {
        ok: true;
        reason: 'already_gone';
        subscriptionId: string;
    }> {
        const billing = await this.prisma.userBilling.findUnique({
            where: { id: userId },
            select: { stripeSubscriptionId: true, stripeCustomerId: true },
        });
        const targetIds = new Set<string>();
        if (!billing?.stripeSubscriptionId && !billing?.stripeCustomerId) {
            return { ok: true, reason: 'no_subscription' };
        }
        if (!this.stripe) {
            const msg = `Stripe client is not configured; cannot set cancel_at_period_end=${cancelAtPeriodEnd} for user ${userId}`;
            this.logger.error(msg);
            throw new Error(msg);
        }
        if (billing.stripeCustomerId) {
            try {
                const list = await this.stripe.subscriptions.list({
                    customer: billing.stripeCustomerId,
                    status: 'all',
                    limit: 100,
                });
                for (const sub of list.data) {
                    if (sub.status !== 'canceled' && sub.status !== 'incomplete_expired') {
                        targetIds.add(sub.id);
                    }
                }
            }
            catch (listError: any) {
                this.logger.error(`Failed to enumerate subs for customer ${billing.stripeCustomerId} (user ${userId}): ${String(listError?.message || listError)}`);
                throw listError;
            }
        }
        if (billing.stripeSubscriptionId) {
            targetIds.add(billing.stripeSubscriptionId);
        }
        if (targetIds.size === 0) {
            return { ok: true, reason: 'no_subscription' };
        }
        let representativeSubId: string | null = null;
        let anyAlreadyGone = false;
        let anyUpdated = false;
        for (const subId of targetIds) {
            representativeSubId = subId;
            try {
                await this.stripe.subscriptions.update(subId, {
                    cancel_at_period_end: cancelAtPeriodEnd,
                });
                anyUpdated = true;
            }
            catch (error: any) {
                let effectiveCode: string | undefined = error?.code ?? error?.raw?.code;
                if (effectiveCode !== 'resource_missing') {
                    try {
                        const actual = await this.stripe.subscriptions.retrieve(subId);
                        if (actual.cancel_at_period_end === cancelAtPeriodEnd) {
                            this.logger.warn(`Stripe update threw but retrieve confirmed desired state (cancel_at_period_end=${cancelAtPeriodEnd}) for ${subId}; treating as success.`);
                            anyUpdated = true;
                            continue;
                        }
                        this.logger.error(`Stripe update failed for ${subId} (user ${userId}): actual cancel_at_period_end=${actual.cancel_at_period_end}, wanted=${cancelAtPeriodEnd}`);
                        throw error;
                    }
                    catch (verifyError: any) {
                        const verifyCode = verifyError?.code ?? verifyError?.raw?.code;
                        if (verifyCode === 'resource_missing') {
                            effectiveCode = 'resource_missing';
                        }
                        else if (verifyError === error) {
                            throw error;
                        }
                        else {
                            this.logger.error(`Stripe update threw AND retrieve verification failed for ${subId} (user ${userId}): update=${String(error?.message || error)} verify=${String(verifyError?.message || verifyError)}`);
                            throw error;
                        }
                    }
                }
                if (effectiveCode === 'resource_missing') {
                    anyAlreadyGone = true;
                    await this.prisma.userBilling.updateMany({
                        where: { id: userId, stripeSubscriptionId: subId },
                        data: { stripeSubscriptionId: null },
                    });
                    await this.auditService.log(userId, 'SUBSCRIPTION_RECONCILED_MISSING', {
                        reason: 'stripe_resource_missing',
                        staleSubscriptionId: subId,
                        attemptedCancelAtPeriodEnd: cancelAtPeriodEnd,
                    }, userId);
                    this.logger.warn(`Reconciled local billing for user ${userId}: Stripe returned resource_missing for ${subId}`);
                    continue;
                }
                this.logger.error(`Failed to set cancel_at_period_end=${cancelAtPeriodEnd} on ${subId} (user ${userId}): ${String(error?.message || error)}`);
                throw error;
            }
        }
        if (!anyUpdated && anyAlreadyGone) {
            await this.prisma.userBilling.update({
                where: { id: userId },
                data: { planStatus: 'CANCELLED', cancelledAt: new Date() },
            });
            return {
                ok: true,
                reason: 'already_gone',
                subscriptionId: representativeSubId!,
            };
        }
        return {
            ok: true,
            reason: 'updated',
            subscriptionId: representativeSubId!,
        };
    }
}
