import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { TrialService } from './trial.service';
import { BillingAuditService } from './billing-audit.service';
import { BillingInterval, PlanStatus } from '../billing.constants';
import { ReferralService } from '../../referral/referral.service';
import Stripe from 'stripe';
@Injectable()
export class StripeWebhookService {
    private readonly logger = new Logger(StripeWebhookService.name);
    private stripe: Stripe | null = null;
    constructor(private configService: ConfigService, private prisma: PrismaService, private trialService: TrialService, private auditService: BillingAuditService, private referralService: ReferralService) {
        const secretKey = this.configService.get<string>('STRIPE_SECRET_KEY');
        if (secretKey) {
            this.stripe = new Stripe(secretKey);
        }
    }
    async handleWebhook(payload: Buffer, signature: string): Promise<{
        received: boolean;
    }> {
        if (!this.stripe)
            throw new Error('Stripe not configured');
        const webhookSecret = this.configService.get<string>('STRIPE_WEBHOOK_SECRET');
        if (!webhookSecret)
            throw new Error('Webhook secret not configured');
        let event: Stripe.Event;
        try {
            event = this.stripe.webhooks.constructEvent(payload, signature, webhookSecret);
        }
        catch (err) {
            this.logger.error('Webhook signature verification failed', err);
            throw new BadRequestException('Invalid signature');
        }
        const existingEvent = await this.prisma.stripeEvent.findUnique({
            where: { id: event.id },
        });
        if (existingEvent?.status === 'PROCESSED') {
            this.logger.log(`Event ${event.id} already processed, skipping`);
            return { received: true };
        }
        let userId: string | null = null;
        try {
            userId = await this.processEvent(event);
            await this.prisma.stripeEvent.upsert({
                where: { id: event.id },
                update: { type: event.type, userId: userId ?? undefined, status: 'PROCESSED', processedAt: new Date(), errorMessage: null },
                create: { id: event.id, type: event.type, userId: userId ?? undefined, status: 'PROCESSED', processedAt: new Date() },
            });
            this.logger.log(`Successfully processed event ${event.id} (${event.type})`);
        }
        catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            this.logger.error(`Error processing event ${event.id}: ${message}`);
            await this.prisma.stripeEvent.upsert({
                where: { id: event.id },
                update: { type: event.type, userId: userId ?? undefined, status: 'FAILED', processedAt: null, errorMessage: message },
                create: { id: event.id, type: event.type, userId: userId ?? undefined, status: 'FAILED', errorMessage: message },
            });
            throw error;
        }
        return { received: true };
    }
    private async processEvent(event: Stripe.Event): Promise<string | null> {
        switch (event.type) {
            case 'checkout.session.completed':
                return this.handleCheckoutCompleted(event.data.object as Stripe.Checkout.Session);
            case 'customer.subscription.created':
                return this.handleSubscriptionCreated(event.data.object as Stripe.Subscription);
            case 'customer.subscription.updated':
                return this.handleSubscriptionUpdated(event.data.object as Stripe.Subscription);
            case 'customer.subscription.deleted':
                return this.handleSubscriptionDeleted(event.data.object as Stripe.Subscription);
            case 'invoice.payment_succeeded':
                return this.handlePaymentSucceeded(event.data.object as Stripe.Invoice);
            case 'invoice.payment_failed':
                return this.handlePaymentFailed(event.data.object as Stripe.Invoice);
            case 'customer.subscription.trial_will_end':
                return this.handleTrialWillEnd(event.data.object as Stripe.Subscription);
            default:
                this.logger.log(`Unhandled event type: ${event.type}`);
                return null;
        }
    }
    private async handleCheckoutCompleted(session: Stripe.Checkout.Session): Promise<string | null> {
        const userId = session.metadata?.userId ?? session.metadata?.clinicId;
        if (!userId) {
            this.logger.warn('Checkout session without userId metadata');
            return null;
        }
        const subscriptionId = typeof session.subscription === 'string' ? session.subscription : session.subscription?.id;
        const userState = await this.prisma.user.findUnique({
            where: { id: userId },
            select: {
                deletionRequestedAt: true,
                finalizationStartedAt: true,
                anonymizedAt: true,
            },
        });
        if (userState?.anonymizedAt ||
            userState?.finalizationStartedAt ||
            userState?.deletionRequestedAt) {
            this.logger.warn(`Refusing late checkout.session.completed for user ${userId}: account is in deletion state (requested=${!!userState.deletionRequestedAt}, finalizing=${!!userState.finalizationStartedAt}, anonymized=${!!userState.anonymizedAt}).`);
            if (!subscriptionId) {
                return null;
            }
            if (!this.stripe) {
                throw new Error(`Cannot cancel late subscription ${subscriptionId} for deletion-pending user ${userId}: Stripe client unavailable. Webhook must be retried.`);
            }
            try {
                await this.stripe.subscriptions.cancel(subscriptionId);
            }
            catch (cancelError: any) {
                const code = cancelError?.code ?? cancelError?.raw?.code;
                if (code === 'resource_missing') {
                    this.logger.log(`Late subscription ${subscriptionId} already missing in Stripe for deletion-pending user ${userId}`);
                    return null;
                }
                this.logger.error(`Failed to cancel late subscription ${subscriptionId} for deletion-pending user ${userId} (will be retried): ${String(cancelError?.message || cancelError)}`);
                throw cancelError;
            }
            return null;
        }
        let subscription: Stripe.Subscription | null = null;
        if (subscriptionId) {
            try {
                subscription = (await this.stripe?.subscriptions.retrieve(subscriptionId)) ?? null;
            }
            catch { }
        }
        const trialApplied = session.metadata?.trialApplied === 'true';
        const isTrialing = subscription?.status === 'trialing' || (!subscription && trialApplied);
        let planStatus: PlanStatus = 'INACTIVE';
        if (subscription)
            planStatus = this.mapStripeStatusToPlanStatus(subscription.status);
        else if (isTrialing)
            planStatus = 'TRIAL';
        const interval = this.getIntervalFromSubscription(subscription);
        await this.prisma.userBilling.update({
            where: { id: userId },
            data: {
                stripeSubscriptionId: subscriptionId,
                planStatus,
                trialPhase: isTrialing ? 'PHASE_2' : 'NONE',
                trialPhase2StartsAt: isTrialing && subscription?.trial_start
                    ? new Date(subscription.trial_start * 1000)
                    : isTrialing ? new Date() : null,
                ...(interval ? { billingInterval: interval } : {}),
            },
        });
        await this.auditService.log(userId, 'CHECKOUT_COMPLETED', {
            sessionId: session.id, subscriptionId, trialApplied: isTrialing,
        });
        this.logger.log(`Checkout completed for user ${userId}, trialing=${isTrialing}`);
        return userId;
    }
    private async handleSubscriptionCreated(subscription: Stripe.Subscription): Promise<string | null> {
        const billing = await this.findUserByCustomer(subscription.customer as string);
        if (!billing)
            return null;
        const planStatus = this.mapStripeStatusToPlanStatus(subscription.status);
        const isTrialing = subscription.status === 'trialing';
        const interval = this.getIntervalFromSubscription(subscription);
        await this.prisma.userBilling.update({
            where: { id: billing.id },
            data: {
                stripeSubscriptionId: subscription.id,
                billingInterval: interval,
                planStatus,
                trialPhase: isTrialing ? 'PHASE_2' : 'NONE',
                trialPhase2StartsAt: isTrialing && subscription.trial_start
                    ? new Date(subscription.trial_start * 1000)
                    : isTrialing ? new Date() : null,
            },
        });
        await this.auditService.log(billing.id, 'SUBSCRIPTION_CREATED', {
            subscriptionId: subscription.id, status: subscription.status,
        });
        return billing.id;
    }
    private async handleSubscriptionUpdated(subscription: Stripe.Subscription): Promise<string | null> {
        const billing = await this.findUserByCustomer(subscription.customer as string);
        if (!billing)
            return null;
        const planStatus = this.mapStripeStatusToPlanStatus(subscription.status);
        const interval = this.getIntervalFromSubscription(subscription);
        const updateData: Record<string, unknown> = { planStatus };
        if (interval)
            updateData.billingInterval = interval;
        if (subscription.status === 'trialing') {
            updateData.trialPhase = 'PHASE_2';
            updateData.trialPhase2StartsAt = subscription.trial_start
                ? new Date(subscription.trial_start * 1000)
                : new Date();
        }
        else {
            updateData.trialPhase = 'NONE';
            updateData.trialPhase2StartsAt = null;
        }
        if (subscription.cancel_at_period_end && subscription.current_period_end) {
            updateData.subscriptionEndsAt = new Date(subscription.current_period_end * 1000);
        }
        else if (!subscription.cancel_at_period_end) {
            updateData.subscriptionEndsAt = null;
        }
        if (subscription.canceled_at) {
            updateData.cancelledAt = new Date(subscription.canceled_at * 1000);
        }
        else {
            updateData.cancelledAt = null;
        }
        await this.prisma.userBilling.update({
            where: { id: billing.id },
            data: updateData,
        });
        await this.auditService.log(billing.id, 'SUBSCRIPTION_UPDATED', {
            subscriptionId: subscription.id, status: subscription.status, planStatus,
            cancelAtPeriodEnd: subscription.cancel_at_period_end,
        });
        return billing.id;
    }
    private async handleSubscriptionDeleted(subscription: Stripe.Subscription): Promise<string | null> {
        const billing = await this.findUserByCustomer(subscription.customer as string);
        if (!billing)
            return null;
        await this.prisma.userBilling.update({
            where: { id: billing.id },
            data: { planStatus: 'CANCELLED', cancelledAt: new Date(), trialPhase: 'NONE' },
        });
        await this.auditService.log(billing.id, 'SUBSCRIPTION_CANCELLED', { subscriptionId: subscription.id });
        this.logger.log(`Subscription cancelled for user ${billing.id}`);
        return billing.id;
    }
    private async handlePaymentSucceeded(invoice: Stripe.Invoice): Promise<string | null> {
        const billing = await this.findUserByCustomer(invoice.customer as string);
        if (!billing)
            return null;
        const subscriptionId = typeof invoice.subscription === 'string' ? invoice.subscription : invoice.subscription?.id;
        let subscriptionStatus: Stripe.Subscription.Status | null = null;
        if (subscriptionId) {
            try {
                const sub = await this.stripe?.subscriptions.retrieve(subscriptionId);
                subscriptionStatus = sub?.status ?? null;
            }
            catch { }
        }
        const keepTrialState = subscriptionStatus === 'trialing' ||
            (subscriptionStatus === null && billing.trialPhase === 'PHASE_2' && invoice.amount_paid === 0 && invoice.amount_due === 0);
        if (keepTrialState) {
            await this.auditService.log(billing.id, 'PAYMENT_SUCCEEDED', {
                invoiceId: invoice.id, amountPaid: invoice.amount_paid, billingReason: invoice.billing_reason,
                subscriptionStatus, skippedActivationBecauseTrialing: true,
            });
            return billing.id;
        }
        if (billing.trialPhase !== 'NONE') {
            await this.trialService.endTrial(billing.id);
        }
        await this.prisma.userBilling.update({
            where: { id: billing.id },
            data: { planStatus: 'ACTIVE', trialPhase: 'NONE', trialPhase2StartsAt: null },
        });
        if (invoice.amount_paid > 0) {
            await this.referralService.rewardReferrer(billing.id).catch((err) => {
                this.logger.error(`Failed to process referral reward for ${billing.id}: ${err}`);
            });
        }
        await this.auditService.log(billing.id, 'PAYMENT_SUCCEEDED', {
            invoiceId: invoice.id, amountPaid: invoice.amount_paid, currency: invoice.currency,
            billingReason: invoice.billing_reason, subscriptionStatus,
        });
        this.logger.log(`Payment succeeded for user ${billing.id}`);
        return billing.id;
    }
    private async handlePaymentFailed(invoice: Stripe.Invoice): Promise<string | null> {
        const billing = await this.findUserByCustomer(invoice.customer as string);
        if (!billing)
            return null;
        await this.prisma.userBilling.update({
            where: { id: billing.id },
            data: { planStatus: 'PAST_DUE' },
        });
        await this.auditService.log(billing.id, 'PAYMENT_FAILED', {
            invoiceId: invoice.id, attemptCount: invoice.attempt_count,
        });
        this.logger.warn(`Payment failed for user ${billing.id}`);
        return billing.id;
    }
    private async handleTrialWillEnd(subscription: Stripe.Subscription): Promise<string | null> {
        const billing = await this.findUserByCustomer(subscription.customer as string);
        if (!billing)
            return null;
        this.logger.log(`Trial will end in 3 days for user ${billing.id}`);
        await this.auditService.log(billing.id, 'TRIAL_PHASE_CHANGED', {
            event: 'trial_will_end',
            trialEnd: subscription.trial_end ? new Date(subscription.trial_end * 1000).toISOString() : null,
        });
        return billing.id;
    }
    private async findUserByCustomer(customerId: string) {
        const billing = await this.prisma.userBilling.findFirst({
            where: { stripeCustomerId: customerId },
            select: {
                id: true,
                trialPhase: true,
                planStatus: true,
                user: {
                    select: {
                        deletionRequestedAt: true,
                        finalizationStartedAt: true,
                        anonymizedAt: true,
                    },
                },
            },
        });
        if (!billing)
            return null;
        const u = billing.user;
        if (u?.anonymizedAt || u?.finalizationStartedAt || u?.deletionRequestedAt) {
            this.logger.warn(`Ignoring Stripe webhook for customer ${customerId}: owning user ${billing.id} is in deletion state (requested=${!!u.deletionRequestedAt}, finalizing=${!!u.finalizationStartedAt}, anonymized=${!!u.anonymizedAt})`);
            return null;
        }
        return {
            id: billing.id,
            trialPhase: billing.trialPhase,
            planStatus: billing.planStatus,
        };
    }
    private getIntervalFromSubscription(subscription: Stripe.Subscription | null): BillingInterval | null {
        const price = subscription?.items?.data?.[0]?.price;
        if (!price || typeof price === 'string')
            return null;
        if (price.recurring?.interval === 'year')
            return 'YEARLY';
        if (price.recurring?.interval === 'month')
            return 'MONTHLY';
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
}
