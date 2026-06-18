import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';
interface SendEmailOptions {
    to: string;
    subject: string;
    html: string;
    text?: string;
}
interface WelcomeEmailData {
    userName: string;
    loginUrl: string;
}
interface PasswordResetEmailData {
    userName: string;
    resetUrl: string;
    expiresAt: Date;
}
@Injectable()
export class EmailService {
    private readonly logger = new Logger(EmailService.name);
    private readonly resend: Resend | null;
    private readonly fromEmail: string;
    private readonly fromName: string;
    private readonly frontendUrl: string;
    private readonly isDevelopment: boolean;
    constructor(private configService: ConfigService) {
        const apiKey = this.configService.get<string>('RESEND_API_KEY') || '';
        this.resend = apiKey ? new Resend(apiKey) : null;
        this.fromEmail = this.configService.get<string>('EMAIL_FROM') || 'noreply@your-domain.com';
        this.fromName = this.configService.get<string>('EMAIL_FROM_NAME') || 'YourBrand';
        this.frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:3100';
        this.isDevelopment = this.configService.get<string>('NODE_ENV') === 'development';
    }
    async sendEmail(options: SendEmailOptions): Promise<boolean> {
        if (!this.resend) {
            this.logger.warn('Resend API key not configured. Email not sent.');
            this.logger.debug(`Would have sent email to: ${options.to}`);
            this.logger.debug(`Subject: ${options.subject}`);
            return false;
        }
        try {
            const from = this.fromName
                ? `${this.fromName} <${this.fromEmail}>`
                : this.fromEmail;
            const { error } = await this.resend.emails.send({
                from,
                to: [options.to],
                subject: options.subject,
                html: options.html,
                text: options.text,
            });
            if (error) {
                this.logger.error(`Resend error: [${(error as any)?.name ?? 'unknown'}] ${(error as any)?.message ?? ''}`);
                return false;
            }
            this.logger.log(`Email sent successfully to ${options.to}`);
            return true;
        }
        catch (error) {
            this.logger.error(`Failed to send email: ${error}`);
            return false;
        }
    }
    async sendWelcomeEmail(to: string, data: WelcomeEmailData): Promise<boolean> {
        const html = this.getWelcomeEmailTemplate(data);
        const text = `Bem-vindo ao YourBrand, ${data.userName}! Acesse: ${data.loginUrl}`;
        return this.sendEmail({
            to,
            subject: 'Bem-vindo ao YourBrand!',
            html,
            text,
        });
    }
    async sendPasswordResetEmail(to: string, data: PasswordResetEmailData): Promise<boolean> {
        const expiresFormatted = this.formatDate(data.expiresAt);
        const html = this.getPasswordResetEmailTemplate(data, expiresFormatted);
        const text = `Olá ${data.userName}, use este link para redefinir sua senha: ${data.resetUrl} (válido até ${expiresFormatted})`;
        return this.sendEmail({
            to,
            subject: 'Redefinir senha - YourBrand',
            html,
            text,
        });
    }
    private getWelcomeEmailTemplate(data: WelcomeEmailData): string {
        return `[email template removed]`;
    }
    private getPasswordResetEmailTemplate(data: PasswordResetEmailData, expiresFormatted: string): string {
        return `[email template removed]`;
    }
    private formatDate(date: Date): string {
        return new Intl.DateTimeFormat('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        }).format(date);
    }
    getLoginUrl(): string {
        return `${this.frontendUrl}/login`;
    }
    getPasswordResetUrl(token: string): string {
        return `${this.frontendUrl}/reset-password/${token}`;
    }
    async sendReferralRewardEmail(to: string, data: {
        referrerName: string;
        referredName: string;
    }): Promise<boolean> {
        const html = this.getReferralRewardEmailTemplate(data);
        const text = `Parabéns, ${data.referrerName}! ${data.referredName} assinou o YourBrand usando seu link. R$229 de crédito foram adicionados à sua conta.`;
        return this.sendEmail({
            to,
            subject: 'Você ganhou 1 mês grátis no YourBrand!',
            html,
            text,
        });
    }
    private getReferralRewardEmailTemplate(data: {
        referrerName: string;
        referredName: string;
    }): string {
        return `[email template removed]`;
    }
}
