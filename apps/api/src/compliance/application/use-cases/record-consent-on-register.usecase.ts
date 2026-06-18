import { Inject, Injectable } from '@nestjs/common';
import { RecordUserConsentInput, USER_CONSENT_REPOSITORY, UserConsentRepositoryPort, } from '../ports/user-consent-repository.port';
import type { Prisma } from '@prisma/client';
@Injectable()
export class RecordConsentOnRegisterUseCase {
    constructor(
    @Inject(USER_CONSENT_REPOSITORY)
    private readonly repo: UserConsentRepositoryPort) { }
    async execute(params: {
        userId: string;
        clinicId: string;
        ip?: string | null;
        userAgent?: string | null;
        tx?: Prisma.TransactionClient;
    }): Promise<void> {
        const input: RecordUserConsentInput = {
            userId: params.userId,
            clinicId: params.clinicId,
            termsVersion: 1,
            privacyVersion: 1,
            acceptedAt: new Date(),
            ip: params.ip ?? null,
            userAgent: params.userAgent ?? null,
        };
        await this.repo.record(input, params.tx);
    }
}
