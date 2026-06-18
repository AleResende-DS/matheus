export const BillingIntervalEnum = { MONTHLY: 'MONTHLY', YEARLY: 'YEARLY' } as const;
export type BillingInterval = typeof BillingIntervalEnum[keyof typeof BillingIntervalEnum];
export const PlanStatusEnum = {
    TRIAL: 'TRIAL', ACTIVE: 'ACTIVE', PAST_DUE: 'PAST_DUE', CANCELLED: 'CANCELLED', INACTIVE: 'INACTIVE', COMPLIMENTARY: 'COMPLIMENTARY',
} as const;
export type PlanStatus = typeof PlanStatusEnum[keyof typeof PlanStatusEnum];
export const TrialPhaseEnum = { PHASE_1: 'PHASE_1', PHASE_2: 'PHASE_2', NONE: 'NONE' } as const;
export type TrialPhase = typeof TrialPhaseEnum[keyof typeof TrialPhaseEnum];
export const BILLING_CONSTANTS = {
    TRIAL_PHASE_1_CONSULTATIONS: 5,
    TRIAL_PHASE_1_WARNING_AT: 3,
    TRIAL_PHASE_2_DAYS: 7,
    CHAT_MONTHLY_LIMIT_TRIAL: 10,
    PRICE_MONTHLY: 229,
    PRICE_YEARLY: 199,
} as const;
export const STRIPE_PRICE_ENV_KEYS = {
    MONTHLY: 'STRIPE_PRICE_MONTHLY',
    YEARLY: 'STRIPE_PRICE_YEARLY',
} as const;
export const REFERRAL_COUPON_ID = 'REFERRAL_30_FIRST_MONTH';
