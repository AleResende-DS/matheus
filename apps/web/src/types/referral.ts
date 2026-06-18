export type ReferralStatus = 'PENDING' | 'REWARDED' | 'VOIDED';
export interface ReferralItem {
    id: string;
    name: string;
    email: string;
    status: ReferralStatus;
    createdAt: string;
    rewardedAt: string | null;
}
export interface ReferralStats {
    totalInvited: number;
    totalRewarded: number;
    monthsEarned: number;
}
export interface MyReferralData {
    referralCode: string | null;
    referralUrl: string | null;
    stats: ReferralStats;
    referrals: ReferralItem[];
}
