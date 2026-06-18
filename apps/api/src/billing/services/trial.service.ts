import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { TrialPhase, PlanStatus } from '../billing.constants';
import { BILLING_CONSTANTS } from '../billing.constants';
export interface TrialStatus {
    phase: TrialPhase;
    consultationsUsed: number;
    consultationsLimit: number;
    daysRemainingPhase2: number | null;
    isBlocked: boolean;
    showWarning: boolean;
    canCreateConsultation: boolean;
}
@Injectable()
export class TrialService {
    private readonly logger = new Logger(TrialService.name);
    constructor(private prisma: PrismaService) { }
    async getTrialStatus(userId: string): Promise<TrialStatus> {
        const billing = await this.prisma.userBilling.findUnique({
            where: { id: userId },
            select: {
                trialPhase: true,
                trialConsultationsUsed: true,
                trialPhase2StartsAt: true,
                planStatus: true,
                user: {
                    select: { billingRestorePending: true },
                },
            },
        });
        if (!billing) {
            throw new Error('User billing record not found');
        }
        const { trialPhase, trialConsultationsUsed, trialPhase2StartsAt, planStatus } = billing;
        const consultationsLimit = BILLING_CONSTANTS.TRIAL_PHASE_1_CONSULTATIONS;
        let daysRemainingPhase2: number | null = null;
        if (trialPhase === 'PHASE_2' && trialPhase2StartsAt) {
            const phase2EndDate = new Date(trialPhase2StartsAt);
            phase2EndDate.setDate(phase2EndDate.getDate() + BILLING_CONSTANTS.TRIAL_PHASE_2_DAYS);
            const now = new Date();
            const diffMs = phase2EndDate.getTime() - now.getTime();
            daysRemainingPhase2 = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
        }
        const billingResyncPending = !!billing.user?.billingRestorePending;
        const isBlocked = billingResyncPending ||
            this.isTrialBlocked(trialPhase, trialConsultationsUsed, planStatus);
        const showWarning = trialPhase === 'PHASE_1' &&
            trialConsultationsUsed >= BILLING_CONSTANTS.TRIAL_PHASE_1_WARNING_AT;
        const canCreateConsultation = !billingResyncPending &&
            this.canCreateConsultation(trialPhase, trialConsultationsUsed, planStatus);
        return {
            phase: trialPhase,
            consultationsUsed: trialConsultationsUsed,
            consultationsLimit,
            daysRemainingPhase2,
            isBlocked,
            showWarning,
            canCreateConsultation,
        };
    }
    isTrialBlocked(trialPhase: TrialPhase, consultationsUsed: number, planStatus: PlanStatus): boolean {
        if (planStatus === 'ACTIVE' || planStatus === 'COMPLIMENTARY')
            return false;
        if (planStatus === 'PAST_DUE' || planStatus === 'CANCELLED' || planStatus === 'INACTIVE') {
            return true;
        }
        if (trialPhase === 'PHASE_1') {
            return consultationsUsed >= BILLING_CONSTANTS.TRIAL_PHASE_1_CONSULTATIONS;
        }
        if (trialPhase === 'PHASE_2')
            return false;
        return true;
    }
    canCreateConsultation(trialPhase: TrialPhase, consultationsUsed: number, planStatus: PlanStatus): boolean {
        if (planStatus === 'ACTIVE' || planStatus === 'COMPLIMENTARY')
            return true;
        if (planStatus === 'PAST_DUE' || planStatus === 'CANCELLED' || planStatus === 'INACTIVE') {
            return false;
        }
        if (trialPhase === 'PHASE_1') {
            return consultationsUsed < BILLING_CONSTANTS.TRIAL_PHASE_1_CONSULTATIONS;
        }
        if (trialPhase === 'PHASE_2')
            return true;
        return false;
    }
    async incrementConsultationCount(userId: string): Promise<void> {
        const billing = await this.prisma.userBilling.findUnique({
            where: { id: userId },
            select: { trialPhase: true, trialConsultationsUsed: true, planStatus: true },
        });
        if (!billing) {
            this.logger.warn(`User ${userId} not found for trial increment`);
            return;
        }
        if (billing.trialPhase !== 'PHASE_1')
            return;
        if (billing.planStatus === 'ACTIVE' || billing.planStatus === 'COMPLIMENTARY')
            return;
        await this.prisma.userBilling.update({
            where: { id: userId },
            data: { trialConsultationsUsed: { increment: 1 } },
        });
        this.logger.log(`Incremented trial count for user ${userId}: ${billing.trialConsultationsUsed + 1}`);
    }
    async transitionToPhase2(userId: string): Promise<void> {
        await this.prisma.userBilling.update({
            where: { id: userId },
            data: {
                trialPhase: 'PHASE_2',
                trialPhase2StartsAt: new Date(),
            },
        });
        this.logger.log(`User ${userId} transitioned to Phase 2 trial`);
    }
    async endTrial(userId: string): Promise<void> {
        await this.prisma.userBilling.update({
            where: { id: userId },
            data: { trialPhase: 'NONE' },
        });
        this.logger.log(`Trial ended for user ${userId}`);
    }
}
