import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from '../email/email.service';
import { NotificationService } from '../notification/notification.service';
import Stripe from 'stripe';
@Injectable()
export class ReferralService {
    private readonly logger = new Logger(ReferralService.name);
    private stripe: Stripe | null = null;
    constructor(private prisma: PrismaService, private configService: ConfigService, private emailService: EmailService, private notificationService: NotificationService) {
        const secretKey = this.configService.get<string>('STRIPE_SECRET_KEY');
        if (secretKey) {
            this.stripe = new Stripe(secretKey);
        }
    }
    generateCode(): string {
        return `DR-${randomBytes(3).toString('hex').toUpperCase()}`;
    }
    async generateAndSaveReferralCode(userId: string): Promise<void> {
        const code = this.generateCode();
        await this.prisma.user.update({
            where: { id: userId },
            data: { referralCode: code },
        });
    }
    async claimReferral(referralCode: string, referredUserId: string): Promise<void> {
        const referrer = await this.prisma.user.findUnique({
            where: { referralCode },
            select: { id: true },
        });
        if (!referrer)
            return;
        if (referrer.id === referredUserId)
            return;
        try {
            await this.prisma.referral.create({
                data: { referrerId: referrer.id, referredUserId, status: 'PENDING' },
            });
            this.logger.log(`Referral claimed: ${referrer.id} → ${referredUserId}`);
        }
        catch (error: any) {
            if (error?.code !== 'P2002') {
                this.logger.error(`Unexpected error claiming referral: ${error}`);
            }
        }
    }
    async rewardReferrer(referredUserId: string): Promise<void> {
        const referral = await this.prisma.referral.findUnique({
            where: { referredUserId },
            include: {
                referrer: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        deletionRequestedAt: true,
                        finalizationStartedAt: true,
                        anonymizedAt: true,
                        deletionScheduledAt: true,
                    },
                },
                referred: { select: { name: true } },
            },
        });
        if (!referral || referral.status !== 'PENDING')
            return;
        const r = referral.referrer;
        const pastCutoff = !!r.deletionScheduledAt &&
            r.deletionScheduledAt.getTime() <= Date.now();
        if (r.anonymizedAt ||
            r.finalizationStartedAt ||
            r.deletionRequestedAt ||
            pastCutoff) {
            this.logger.warn(`Skipping referral reward for referrer ${r.id}: account in deletion state (requested=${!!r.deletionRequestedAt}, finalizing=${!!r.finalizationStartedAt}, anonymized=${!!r.anonymizedAt}, pastCutoff=${pastCutoff}). Marking referral as VOIDED.`);
            await this.prisma.referral.update({
                where: { referredUserId },
                data: { status: 'VOIDED' },
            });
            return;
        }
        if (this.stripe) {
            const billing = await this.prisma.userBilling.findUnique({
                where: { id: referral.referrerId },
                select: { stripeCustomerId: true },
            });
            if (billing?.stripeCustomerId) {
                try {
                    await this.stripe.customers.createBalanceTransaction(billing.stripeCustomerId, {
                        amount: -22900,
                        currency: 'brl',
                        description: `Referral reward — ${referral.referred.name} assinou o YourBrand`,
                    });
                }
                catch (error) {
                    this.logger.error(`Failed to apply Stripe credit for referrer ${referral.referrerId}: ${error}`);
                }
            }
            else {
                this.logger.warn(`No stripeCustomerId for referrer ${referral.referrerId} — skipping Stripe credit`);
            }
        }
        await this.prisma.referral.update({
            where: { referredUserId },
            data: { status: 'REWARDED', rewardedAt: new Date() },
        });
        await this.notificationService.create({
            userId: referral.referrerId,
            type: 'REFERRAL_REWARDED',
            title: '1 mês grátis adicionado!',
            body: `${referral.referred.name} assinou o YourBrand usando seu link. R$229 de crédito aplicado na sua próxima fatura.`,
        });
        await this.emailService.sendReferralRewardEmail(referral.referrer.email, {
            referrerName: referral.referrer.name,
            referredName: referral.referred.name,
        });
        this.logger.log(`Referral rewarded: ${referral.referrerId} ← ${referredUserId}`);
    }
    async getMyReferralData(userId: string) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            select: { referralCode: true },
        });
        const referrals = await this.prisma.referral.findMany({
            where: { referrerId: userId },
            include: { referred: { select: { name: true, email: true } } },
            orderBy: { createdAt: 'desc' },
        });
        const rewardedCount = referrals.filter(r => r.status === 'REWARDED').length;
        const frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:3100';
        const referralUrl = user?.referralCode
            ? `${frontendUrl}/register?ref=${user.referralCode}`
            : null;
        return {
            referralCode: user?.referralCode ?? null,
            referralUrl,
            stats: {
                totalInvited: referrals.length,
                totalRewarded: rewardedCount,
                monthsEarned: rewardedCount,
            },
            referrals: referrals.map(r => ({
                id: r.id,
                name: r.referred.name,
                email: r.referred.email,
                status: r.status,
                createdAt: r.createdAt,
                rewardedAt: r.rewardedAt,
            })),
        };
    }
    async validateCode(code: string, requestingUserId?: string): Promise<{
        valid: boolean;
    }> {
        const user = await this.prisma.user.findUnique({
            where: { referralCode: code },
            select: { id: true },
        });
        if (!user)
            return { valid: false };
        if (requestingUserId && user.id === requestingUserId)
            return { valid: false };
        return { valid: true };
    }
    async getPendingReferralForUser(userId: string): Promise<boolean> {
        const referral = await this.prisma.referral.findUnique({
            where: { referredUserId: userId },
            select: { status: true },
        });
        return referral?.status === 'PENDING';
    }
}
