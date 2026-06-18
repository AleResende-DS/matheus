import { Controller, Post, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { Public } from '../common/decorators/public.decorator';
import { EmailWebhookService } from './email-webhook.service';
@ApiTags('webhooks')
@Controller('webhooks')
export class EmailWebhookController {
    constructor(private readonly emailWebhookService: EmailWebhookService) { }
    @Public()
    @Post('resend')
    @ApiOperation({ summary: 'Webhook do Resend para eventos de email transacional' })
    handle(
    @Req()
    req: Request) {
        const rawBody = (req as Request & {
            rawBody?: Buffer;
        }).rawBody;
        const payload = rawBody
            ? rawBody.toString('utf8')
            : JSON.stringify(req.body || {});
        return this.emailWebhookService.handleResendWebhook(payload, {
            id: String(req.headers['svix-id'] ?? ''),
            timestamp: String(req.headers['svix-timestamp'] ?? ''),
            signature: String(req.headers['svix-signature'] ?? ''),
        });
    }
}
