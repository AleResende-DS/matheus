import { Module, Global } from '@nestjs/common';
import { BillingController } from './billing.controller';
import { BillingService } from './billing.service';
import { TrialService } from './services/trial.service';
import { BillingAuditService } from './services/billing-audit.service';
import { StripeWebhookService } from './services/stripe-webhook.service';
import { SubscriptionGuard } from './guards/subscription.guard';
import { ReferralModule } from '../referral/referral.module';
@Global()
@Module({
    imports: [ReferralModule],
    controllers: [BillingController],
    providers: [
        BillingService,
        TrialService,
        BillingAuditService,
        StripeWebhookService,
        SubscriptionGuard,
    ],
    exports: [
        BillingService,
        TrialService,
        SubscriptionGuard,
    ],
})
export class BillingModule {
}
