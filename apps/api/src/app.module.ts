import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';
import { PrismaModule } from './prisma/prisma.module';
import { RedisModule } from './redis/redis.module';
import { BetterAuthModule, BetterAuthGuard } from './better-auth';
import { UserModule } from './user/user.module';
import { ConsultationModule } from './consultation/consultation.module';
import { DocumentModule } from './document/document.module';
import { DocumentTemplateModule } from './document-template/document-template.module';
import { TranscriptionModule } from './transcription/transcription.module';
import { AiModule } from './ai/ai.module';
import { StorageModule } from './storage/storage.module';
import { BillingModule } from './billing/billing.module';
import { EmailModule } from './email/email.module';
import { ExportModule } from './export/export.module';
import { GovernanceModule } from './governance/governance.module';
import { QueueModule } from './queue/queue.module';
import { HealthModule } from './health/health.module';
import { ComplianceModule } from './compliance/compliance.module';
import { FeedbackModule } from './feedback/feedback.module';
import { ReferralModule } from './referral/referral.module';
import { AdminModule } from './admin/admin.module';
import { ChatModule } from './chat/chat.module';
import { PatientModule } from './patient/patient.module';
import { AccountDeletionModule } from './account-deletion/account-deletion.module';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { SubscriptionGuard } from './billing/guards/subscription.guard';
@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            envFilePath: '../../.env',
        }),
        ThrottlerModule.forRoot([
            {
                name: 'default',
                ttl: 60000,
                limit: 200,
            },
            {
                name: 'ai',
                ttl: 60000,
                limit: 200,
            },
        ]),
        PrismaModule,
        RedisModule,
        BetterAuthModule,
        ScheduleModule.forRoot(),
        UserModule,
        ConsultationModule,
        PatientModule,
        DocumentModule,
        DocumentTemplateModule,
        TranscriptionModule,
        AiModule,
        StorageModule,
        BillingModule,
        EmailModule,
        ExportModule,
        GovernanceModule,
        QueueModule,
        HealthModule,
        ComplianceModule,
        FeedbackModule,
        ReferralModule,
        AdminModule,
        ChatModule,
        AccountDeletionModule,
    ],
    providers: [
        {
            provide: APP_FILTER,
            useClass: GlobalExceptionFilter,
        },
        {
            provide: APP_GUARD,
            useClass: ThrottlerGuard,
        },
        {
            provide: APP_GUARD,
            useClass: BetterAuthGuard,
        },
        {
            provide: APP_GUARD,
            useClass: SubscriptionGuard,
        },
        {
            provide: APP_INTERCEPTOR,
            useClass: TransformInterceptor,
        },
    ],
})
export class AppModule {
}
