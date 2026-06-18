import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
@Injectable()
export class AnonymizerService {
    private readonly logger = new Logger(AnonymizerService.name);
    constructor(private readonly prisma: PrismaService, private readonly storage: StorageService) { }
    async anonymize(userId: string): Promise<{
        anonymized: boolean;
    }> {
        const now = new Date();
        const anonymousEmail = `deleted-${userId}@yourbrand.deleted`;
        return await this.prisma.$transaction(async (tx) => {
            const existing = await tx.user.findUnique({
                where: { id: userId },
                select: {
                    id: true,
                    email: true,
                    photo: true,
                    anonymizedAt: true,
                    deletionRequestedAt: true,
                    deletionScheduledAt: true,
                },
            });
            if (!existing) {
                this.logger.warn(`Anonymize called for missing user ${userId}`);
                return { anonymized: false };
            }
            if (existing.anonymizedAt) {
                this.logger.log(`User ${userId} already anonymized at ${existing.anonymizedAt.toISOString()}`);
                return { anonymized: false };
            }
            if (!existing.deletionRequestedAt || !existing.deletionScheduledAt) {
                this.logger.warn(`Anonymize skipped for user ${userId}: deletion was cancelled before finalization ran`);
                return { anonymized: false };
            }
            if (existing.deletionScheduledAt > now) {
                this.logger.warn(`Anonymize skipped for user ${userId}: scheduledAt=${existing.deletionScheduledAt.toISOString()} is still in the future`);
                return { anonymized: false };
            }
            await tx.account.deleteMany({ where: { userId } });
            await tx.session.deleteMany({ where: { userId } });
            await tx.userFeedback.deleteMany({ where: { userId } });
            await tx.notification.deleteMany({ where: { userId } });
            await tx.chatSession.deleteMany({ where: { userId } });
            await tx.documentTemplate.deleteMany({
                where: { userId, isSystem: false },
            });
            await tx.verification.deleteMany({
                where: { identifier: existing.email },
            });
            await tx.passwordReset.deleteMany({
                where: { email: existing.email },
            });
            await tx.userConsent.updateMany({
                where: { userId },
                data: { ip: null, userAgent: null },
            });
            await tx.user.update({
                where: { id: userId },
                data: {
                    name: 'Médico Excluído',
                    email: anonymousEmail,
                    phone: null,
                    image: null,
                    photo: null,
                    crm: null,
                    rqe: null,
                    specialty: null,
                    subSpecialty: null,
                    clinicName: null,
                    address: null,
                    addressNumber: null,
                    neighborhood: null,
                    city: null,
                    state: null,
                    zipCode: null,
                    referralCode: null,
                    deletedAt: now,
                    anonymizedAt: now,
                    isActive: false,
                },
            });
            await tx.patient.updateMany({
                where: { userId },
                data: {
                    name: 'Paciente Anônimo',
                    cpf: null,
                    email: null,
                    phone: null,
                    birthDate: null,
                    zipCode: null,
                    street: null,
                    number: null,
                    complement: null,
                    neighborhood: null,
                    city: null,
                    state: null,
                    medicalData: null as any,
                    aiSummary: null,
                },
            });
            await tx.userBilling.updateMany({
                where: { id: userId },
                data: {
                    taxId: null,
                    stripeCustomerId: null,
                    stripeSubscriptionId: null,
                },
            });
            await tx.aiAgentRun.updateMany({
                where: { userId },
                data: {
                    meta: null as any,
                    warnings: null as any,
                    errorMessage: null,
                },
            });
            await tx.billingAuditLog.updateMany({
                where: { userId },
                data: {
                    details: null as any,
                    ipAddress: null,
                },
            });
            await tx.accountDeletionAudit.updateMany({
                where: { userId },
                data: {
                    ipAddress: null,
                    userAgent: null,
                    reason: null,
                },
            });
            if (existing.photo) {
                await tx.user.update({
                    where: { id: userId },
                    data: { orphanedPhotoKey: existing.photo },
                });
            }
            return { anonymized: true, photoKey: existing.photo };
        }).then(async (result) => {
            if (!result.anonymized)
                return { anonymized: false };
            if (result.photoKey) {
                try {
                    await this.storage.deleteFile(result.photoKey);
                    await this.prisma.user.update({
                        where: { id: userId },
                        data: { orphanedPhotoKey: null },
                    });
                    this.logger.log(`Deleted profile photo blob ${result.photoKey} for anonymized user ${userId}`);
                }
                catch (error: any) {
                    this.logger.error(`Failed to delete profile photo blob ${result.photoKey} for anonymized user ${userId} (will retry via reconciler): ${String(error?.message || error)}`);
                }
            }
            this.logger.log(`User ${userId} anonymized successfully`);
            return { anonymized: true };
        });
    }
    async reconcileOrphanedPhotos(): Promise<{
        attempted: number;
        cleared: number;
    }> {
        const users = await this.prisma.user.findMany({
            where: {
                orphanedPhotoKey: { not: null },
                anonymizedAt: { not: null },
            },
            select: { id: true, orphanedPhotoKey: true },
        });
        let cleared = 0;
        for (const { id, orphanedPhotoKey } of users) {
            if (!orphanedPhotoKey)
                continue;
            try {
                await this.storage.deleteFile(orphanedPhotoKey);
                await this.prisma.user.updateMany({
                    where: { id, orphanedPhotoKey },
                    data: { orphanedPhotoKey: null },
                });
                cleared += 1;
                this.logger.log(`Reconciler cleared orphaned photo ${orphanedPhotoKey} for user ${id}`);
            }
            catch (error: any) {
                this.logger.error(`Reconciler failed to delete orphaned photo ${orphanedPhotoKey} for user ${id} (will retry next run): ${String(error?.message || error)}`);
            }
        }
        return { attempted: users.length, cleared };
    }
}
