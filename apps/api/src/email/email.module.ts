import { Module, Global } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EmailService } from './email.service';
import { EmailWebhookService } from './email-webhook.service';
import { EmailWebhookController } from './email-webhook.controller';
@Global()
@Module({
    imports: [ConfigModule],
    controllers: [EmailWebhookController],
    providers: [EmailService, EmailWebhookService],
    exports: [EmailService, EmailWebhookService],
})
export class EmailModule {
}
