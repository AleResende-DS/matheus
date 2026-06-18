import { Module } from '@nestjs/common';
import { USER_CONSENT_REPOSITORY } from './application/ports/user-consent-repository.port';
import { RecordConsentOnRegisterUseCase } from './application/use-cases/record-consent-on-register.usecase';
import { PrismaUserConsentRepository } from './infrastructure/prisma-user-consent.repository';
@Module({
    providers: [
        RecordConsentOnRegisterUseCase,
        {
            provide: USER_CONSENT_REPOSITORY,
            useClass: PrismaUserConsentRepository,
        },
    ],
    exports: [RecordConsentOnRegisterUseCase],
})
export class ComplianceModule {
}
