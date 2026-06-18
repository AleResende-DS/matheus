export type TrialPhase = 'PHASE_1' | 'PHASE_2' | 'NONE';
export type BillingInterval = 'MONTHLY' | 'YEARLY';
export type PlanStatus = 'TRIAL' | 'ACTIVE' | 'PAST_DUE' | 'CANCELLED' | 'INACTIVE' | 'COMPLIMENTARY';
export interface TrialStatus {
    phase: TrialPhase;
    consultationsUsed: number;
    consultationsLimit: number;
    daysRemainingPhase2: number | null;
    isBlocked: boolean;
    showWarning: boolean;
}
export interface PlanInfo {
    interval: BillingInterval | null;
    status: PlanStatus;
}
export interface BillingInfo {
    nextBillingDate: string | null;
    estimatedAmount: number;
    currency: string;
}
export interface PriceInfo {
    interval: string;
    price: number;
}
export interface BillingStatusResponse {
    trial: TrialStatus;
    plan: PlanInfo;
    billing: BillingInfo;
    prices: PriceInfo[];
    pendingIntervalChange?: {
        interval: BillingInterval;
        effectiveAt: string;
    } | null;
    canCreateConsultation: boolean;
    isReadOnly: boolean;
    complimentaryExpiresAt?: string | null;
}
export interface CreateCheckoutRequest {
    returnUrl: string;
    interval?: BillingInterval;
}
export interface CreateCheckoutResponse {
    url: string;
    sessionId?: string;
}
export interface CreatePortalRequest {
    returnUrl: string;
}
export interface CreatePortalResponse {
    url: string;
}
export const BILLING_CONSTANTS = {
    TRIAL_PHASE_1_CONSULTATIONS: 5,
    TRIAL_PHASE_1_WARNING_AT: 3,
    TRIAL_PHASE_2_DAYS: 7,
    INTERVAL_LABELS: {
        MONTHLY: 'Mensal',
        YEARLY: 'Anual',
    } as Record<BillingInterval, string>,
    STATUS_LABELS: {
        TRIAL: 'Trial',
        ACTIVE: 'Ativo',
        PAST_DUE: 'Pagamento Pendente',
        CANCELLED: 'Cancelado',
        INACTIVE: 'Inativo',
        COMPLIMENTARY: 'Cortesia',
    } as Record<PlanStatus, string>,
    PHASE_LABELS: {
        PHASE_1: 'Trial Gratuito',
        PHASE_2: 'Período de Teste',
        NONE: 'Ativo',
    } as Record<TrialPhase, string>,
} as const;
export function formatPrice(cents: number): string {
    return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL',
    }).format(cents / 100);
}
export function getTrialRemainingConsultations(trial: TrialStatus): number {
    if (trial.phase !== 'PHASE_1')
        return Infinity;
    return Math.max(0, trial.consultationsLimit - trial.consultationsUsed);
}
