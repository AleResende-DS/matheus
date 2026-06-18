export interface AdminOverview {
    kpis: {
        totalUsers: number;
        prevTotalUsers: number;
        usersWithTwoPlus: number;
        freeUsers: number;
        trialUsers: number;
        payingUsers: number;
        complimentaryUsers: number;
        prevPayingUsers: number;
    };
    planSplit: {
        interval: string | null;
        count: number;
    }[];
    growthData: {
        truncate?: string;
        users?: {
            period: string;
            count: number;
        }[];
        consultations?: {
            period: string;
            count: number;
        }[];
        newUsers?: {
            period: string;
            count: number;
        }[];
        newConsultations?: {
            period: string;
            count: number;
        }[];
    };
    consultationMetrics: {
        longestDurationSec?: number;
        shortestDurationSec?: number;
        avgDurationSec?: number;
        longestSeconds?: number;
        longestDoctorName?: string | null;
        longestDate?: string | null;
        shortestSeconds?: number;
        shortestDoctorName?: string | null;
        shortestDate?: string | null;
        avgSeconds?: number;
        prevAvgSeconds?: number | null;
        avgDocsPerConsultation: number;
    };
    heatmap: {
        dow: number;
        hour: number;
        count: number;
    }[];
    funnel: {
        stage: string;
        count: number;
    }[];
    businessMetrics: {
        monthlySubCount: number;
        yearlySubCount: number;
        churnRate: number;
        cancelledInPeriod: number;
        activeAtPeriodStart: number;
        totalReferrals: number;
        convertedReferrals: number;
        referralConversionRate: number;
    };
}
export interface AdminAiUsage {
    totals: {
        totalTokens: number;
        promptTokens: number;
        outputTokens: number;
        totalCost: number;
        totalRuns: number;
        distinctUsers: number;
        distinctConsultations: number;
        totalConsultationMinutes: number;
    };
    perAgent: {
        agent: string;
        totalTokens: number;
        totalCost: number;
        count: number;
    }[];
    timeSeries: {
        truncate: string;
        data: {
            period: string;
            tokens: number;
            cost: number;
        }[];
    };
    errorRates: {
        agent: string;
        total: number;
        errors: number;
        errorRate: number;
    }[];
    docTypes: {
        type: string;
        count: number;
    }[];
}
export interface AdminLead {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    specialty: string | null;
    createdAt: string;
    planStatus: string;
    trialPhase: string;
    billingInterval: string | null;
    trialPhase2StartsAt: string | null;
    consultationCount: number;
}
export interface AdminLeadsResponse {
    data: AdminLead[];
    total: number;
    page: number;
    pageSize: number;
}
export interface AiModelPricing {
    id: string;
    provider: string;
    model: string;
    inputPricePer1MTokens: number;
    outputPricePer1MTokens: number;
    audioInputPricePer1MTokens: number | null;
    supportsAudio: boolean;
    isDefault: boolean;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}
export interface UnknownModel {
    provider: string;
    model: string;
    count: number;
}
