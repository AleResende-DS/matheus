import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import type { RecordUserConsentInput, UserConsentRepositoryPort, } from '../application/ports/user-consent-repository.port';
@Injectable()
export class PrismaUserConsentRepository implements UserConsentRepositoryPort {
    constructor(private readonly prisma: PrismaService) { }
    async record(input: RecordUserConsentInput, tx?: Prisma.TransactionClient): Promise<void> {
        const client = tx ?? this.prisma;
        await client.userConsent.create({
            data: {
                userId: input.userId,
                termsVersion: input.termsVersion,
                privacyVersion: input.privacyVersion,
                acceptedAt: input.acceptedAt ?? new Date(),
                ip: input.ip ?? null,
                userAgent: input.userAgent ?? null,
            },
        });
    }
}
