import { Injectable, Logger, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from '../email/email.service';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import { hashPassword as betterAuthHashPassword } from 'better-auth/crypto';
interface RequestPasswordResetResult {
    success: boolean;
    message: string;
}
interface ValidateTokenResult {
    valid: boolean;
    email?: string;
    userId?: string;
    hasCredentialAccount?: boolean;
}
interface ResetPasswordResult {
    success: boolean;
    message: string;
}
@Injectable()
export class PasswordResetService {
    private readonly logger = new Logger(PasswordResetService.name);
    private readonly tokenExpirationHours = 24;
    constructor(private prisma: PrismaService, private emailService: EmailService, private configService: ConfigService) { }
    async requestPasswordReset(email: string): Promise<RequestPasswordResetResult> {
        const normalizedEmail = email.toLowerCase().trim();
        try {
            const user = await this.prisma.user.findUnique({
                where: { email: normalizedEmail },
                include: {
                    accounts: {
                        select: {
                            providerId: true,
                        },
                    },
                },
            });
            if (!user) {
                this.logger.debug(`Password reset requested for non-existent email: ${normalizedEmail}`);
                return {
                    success: true,
                    message: 'Se uma conta existir com este email, você receberá um link de recuperação.',
                };
            }
            const isPastCutoff = !!user.deletionScheduledAt &&
                user.deletionScheduledAt.getTime() <= Date.now();
            if (user.anonymizedAt ||
                user.finalizationStartedAt ||
                isPastCutoff) {
                this.logger.warn(`Refusing password reset for user ${user.id}: account in deletion state (anonymized=${!!user.anonymizedAt}, finalizing=${!!user.finalizationStartedAt}, pastCutoff=${isPastCutoff})`);
                return {
                    success: true,
                    message: 'Se uma conta existir com este email, você receberá um link de recuperação.',
                };
            }
            const hasCredentialAccount = user.accounts.some(acc => acc.providerId === 'credential');
            const hasOAuthAccount = user.accounts.some(acc => acc.providerId !== 'credential');
            this.logger.debug(`User ${user.id} has credential: ${hasCredentialAccount}, OAuth: ${hasOAuthAccount}`);
            const token = this.generateSecureToken();
            const expiresAt = new Date(Date.now() + this.tokenExpirationHours * 60 * 60 * 1000);
            await this.prisma.verification.deleteMany({
                where: { identifier: normalizedEmail },
            });
            await this.prisma.verification.create({
                data: {
                    identifier: normalizedEmail,
                    value: token,
                    expiresAt,
                },
            });
            const isSetupPassword = !hasCredentialAccount && hasOAuthAccount;
            const resetUrl = this.emailService.getPasswordResetUrl(token);
            await this.emailService.sendPasswordResetEmail(normalizedEmail, {
                userName: user.name,
                resetUrl,
                expiresAt,
            });
            this.logger.log(`Password ${isSetupPassword ? 'setup' : 'reset'} email sent to ${normalizedEmail}`);
            return {
                success: true,
                message: 'Se uma conta existir com este email, você receberá um link de recuperação.',
            };
        }
        catch (error) {
            this.logger.error(`Error requesting password reset: ${error}`);
            return {
                success: true,
                message: 'Se uma conta existir com este email, você receberá um link de recuperação.',
            };
        }
    }
    async validateToken(token: string): Promise<ValidateTokenResult> {
        this.logger.debug(`Validating token: ${token.substring(0, 10)}...`);
        try {
            const verification = await this.prisma.verification.findFirst({
                where: {
                    value: token,
                    expiresAt: {
                        gt: new Date(),
                    },
                },
            });
            this.logger.debug(`Verification found: ${verification ? 'yes' : 'no'}`);
            if (!verification) {
                this.logger.debug('Token not found or expired');
                return { valid: false };
            }
            const user = await this.prisma.user.findUnique({
                where: { email: verification.identifier },
                include: {
                    accounts: {
                        select: { providerId: true },
                    },
                },
            });
            if (!user) {
                this.logger.debug('User not found for email');
                return { valid: false };
            }
            const hasCredentialAccount = user.accounts.some(acc => acc.providerId === 'credential');
            this.logger.debug(`Token valid - email: ${verification.identifier}, userId: ${user.id}`);
            return {
                valid: true,
                email: verification.identifier,
                userId: user.id,
                hasCredentialAccount,
            };
        }
        catch (error) {
            this.logger.error(`Error validating token: ${error}`);
            return { valid: false };
        }
    }
    async resetPassword(token: string, newPassword: string): Promise<ResetPasswordResult> {
        if (newPassword.length < 8) {
            throw new BadRequestException('A senha deve ter pelo menos 8 caracteres');
        }
        if (newPassword.length > 128) {
            throw new BadRequestException('A senha deve ter no máximo 128 caracteres');
        }
        const tokenValidation = await this.validateToken(token);
        if (!tokenValidation.valid || !tokenValidation.email || !tokenValidation.userId) {
            throw new BadRequestException('Token inválido ou expirado');
        }
        const targetUser = await this.prisma.user.findUnique({
            where: { id: tokenValidation.userId },
            select: {
                anonymizedAt: true,
                finalizationStartedAt: true,
                deletionScheduledAt: true,
            },
        });
        const isPastCutoff = !!targetUser?.deletionScheduledAt &&
            targetUser.deletionScheduledAt.getTime() <= Date.now();
        if (!targetUser ||
            targetUser.anonymizedAt ||
            targetUser.finalizationStartedAt ||
            isPastCutoff) {
            await this.prisma.verification.deleteMany({
                where: { value: token },
            });
            this.logger.warn(`Refusing password reset for user ${tokenValidation.userId}: account in deletion state (anonymized=${!!targetUser?.anonymizedAt}, finalizing=${!!targetUser?.finalizationStartedAt}, pastCutoff=${isPastCutoff})`);
            throw new BadRequestException('Esta conta não pode mais ter a senha alterada.');
        }
        try {
            const hashedPassword = await this.hashPassword(newPassword);
            const credentialAccount = await this.prisma.account.findFirst({
                where: {
                    userId: tokenValidation.userId,
                    providerId: 'credential',
                },
            });
            const fencedUserId = tokenValidation.userId;
            if (credentialAccount) {
                await this.prisma.fencedWrite(fencedUserId, (tx) => tx.account.update({
                    where: { id: credentialAccount.id },
                    data: {
                        password: hashedPassword,
                        updatedAt: new Date(),
                    },
                }));
                this.logger.log(`Password reset for user ${fencedUserId}`);
            }
            else {
                await this.prisma.fencedWrite(fencedUserId, (tx) => tx.account.create({
                    data: {
                        userId: fencedUserId,
                        accountId: fencedUserId,
                        providerId: 'credential',
                        password: hashedPassword,
                    },
                }));
                this.logger.log(`Credential account created for OAuth user ${fencedUserId}`);
            }
            await this.prisma.verification.deleteMany({
                where: { value: token },
            });
            return {
                success: true,
                message: 'Senha definida com sucesso',
            };
        }
        catch (error) {
            this.logger.error(`Error resetting password: ${error}`);
            throw new BadRequestException('Erro ao definir senha. Tente novamente.');
        }
    }
    private generateSecureToken(): string {
        return crypto.randomBytes(32).toString('hex');
    }
    private async hashPassword(password: string): Promise<string> {
        const hash = await betterAuthHashPassword(password);
        return hash;
    }
}
