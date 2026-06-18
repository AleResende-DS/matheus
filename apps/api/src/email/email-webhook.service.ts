import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';
type WebhookHeaderValue = string | string[] | undefined;
interface ResendWebhookHeaders {
    id?: WebhookHeaderValue;
    timestamp?: WebhookHeaderValue;
    signature?: WebhookHeaderValue;
}
interface ResendWebhookEvent {
    type: string;
    created_at?: string;
    data?: {
        email_id?: string;
        to?: string | string[];
        created_at?: string;
        [key: string]: unknown;
    };
    [key: string]: unknown;
}
@Injectable()
export class EmailWebhookService {
    private readonly logger = new Logger(EmailWebhookService.name);
    private readonly resend: Resend;
    private readonly webhookSecret: string;
    constructor(private readonly configService: ConfigService) {
        this.resend = new Resend();
        this.webhookSecret = this.configService.get<string>('RESEND_WEBHOOK_SECRET') || '';
    }
    handleResendWebhook(payload: string, headers: ResendWebhookHeaders) {
        if (!this.webhookSecret) {
            this.logger.error('Resend webhook secret not configured');
            throw new BadRequestException('Webhook secret not configured');
        }
        const id = this.normalizeHeader(headers.id);
        const timestamp = this.normalizeHeader(headers.timestamp);
        const signature = this.normalizeHeader(headers.signature);
        if (!id || !timestamp || !signature) {
            throw new BadRequestException('Missing webhook signature headers');
        }
        let event: ResendWebhookEvent;
        try {
            const verified = this.resend.webhooks.verify({
                payload,
                headers: {
                    id,
                    timestamp,
                    signature,
                },
                webhookSecret: this.webhookSecret,
            }) as unknown;
            event = this.parseEvent(verified);
        }
        catch (error) {
            this.logger.warn(`Invalid Resend webhook signature: ${this.formatError(error)}`);
            throw new BadRequestException('Invalid webhook signature');
        }
        this.logEvent(event);
        return { received: true };
    }
    private normalizeHeader(value: WebhookHeaderValue): string | undefined {
        if (Array.isArray(value)) {
            return value[0];
        }
        return value;
    }
    private parseEvent(event: unknown): ResendWebhookEvent {
        if (!event || typeof event !== 'object') {
            throw new BadRequestException('Invalid webhook payload');
        }
        const typed = event as ResendWebhookEvent;
        if (!typed.type) {
            throw new BadRequestException('Invalid webhook payload');
        }
        return typed;
    }
    private logEvent(event: ResendWebhookEvent): void {
        const details = {
            type: event.type,
            emailId: event.data?.email_id,
            to: event.data?.to,
            createdAt: event.created_at || event.data?.created_at,
        };
        const serialized = JSON.stringify(details);
        switch (event.type) {
            case 'email.delivered':
                this.logger.log(`Resend webhook received: ${serialized}`);
                break;
            case 'email.failed':
            case 'email.bounced':
            case 'email.complained':
            case 'email.delivery_delayed':
                this.logger.warn(`Resend webhook issue: ${serialized}`);
                break;
            default:
                this.logger.debug(`Resend webhook ignored: ${serialized}`);
                break;
        }
    }
    private formatError(error: unknown): string {
        if (error instanceof Error) {
            return error.message;
        }
        return String(error);
    }
}
