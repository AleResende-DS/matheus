import type { Prisma } from '@prisma/client';
export const USER_CONSENT_REPOSITORY = Symbol('USER_CONSENT_REPOSITORY');
export type RecordUserConsentInput = {
    userId: string;
    clinicId?: string | null;
    termsVersion: number;
    privacyVersion: number;
    acceptedAt?: Date;
    ip?: string | null;
    userAgent?: string | null;
};
export interface UserConsentRepositoryPort {
    record(input: RecordUserConsentInput, tx?: Prisma.TransactionClient): Promise<void>;
}
