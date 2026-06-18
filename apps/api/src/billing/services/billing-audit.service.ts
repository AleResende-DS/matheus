import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Prisma } from '@prisma/client';
export type BillingAuditAction = 'CHECKOUT_STARTED' | 'CHECKOUT_COMPLETED' | 'SUBSCRIPTION_CREATED' | 'SUBSCRIPTION_UPDATED' | 'SUBSCRIPTION_CANCELLED' | 'SUBSCRIPTION_UPDATE_FAILED' | 'PAYMENT_SUCCEEDED' | 'PAYMENT_FAILED' | 'TRIAL_PHASE_CHANGED' | 'INTERVAL_CHANGE_REQUESTED' | 'INTERVAL_CHANGE_SCHEDULED' | 'INTERVAL_CHANGE_FAILED' | 'PORTAL_ACCESSED' | 'COMPLIMENTARY_GRANTED' | 'COMPLIMENTARY_REVOKED' | 'COMPLIMENTARY_EXPIRED' | 'SUBSCRIPTION_RECONCILED_MISSING';
export type AuditLogDetails = Prisma.InputJsonValue;
@Injectable()
export class BillingAuditService {
    private readonly logger = new Logger(BillingAuditService.name);
    constructor(private prisma: PrismaService) { }
    async log(userId: string, action: BillingAuditAction, details?: AuditLogDetails, actorId?: string, ipAddress?: string): Promise<void> {
        try {
            await this.prisma.billingAuditLog.create({
                data: {
                    userId: actorId ?? userId,
                    action,
                    details: details ?? Prisma.JsonNull,
                    ipAddress,
                },
            });
            this.logger.log(`Billing audit: ${action} for ${userId}`);
        }
        catch (error) {
            this.logger.error(`Failed to create billing audit log: ${error}`);
        }
    }
    async getLogsForUser(userId: string, options?: {
        limit?: number;
        offset?: number;
        action?: BillingAuditAction;
        startDate?: Date;
        endDate?: Date;
    }) {
        const { limit = 50, offset = 0, action, startDate, endDate } = options || {};
        const where: Record<string, unknown> = { userId };
        if (action) {
            where.action = action;
        }
        if (startDate || endDate) {
            where.createdAt = {};
            if (startDate) {
                (where.createdAt as Record<string, unknown>).gte = startDate;
            }
            if (endDate) {
                (where.createdAt as Record<string, unknown>).lte = endDate;
            }
        }
        const [logs, total] = await Promise.all([
            this.prisma.billingAuditLog.findMany({
                where,
                orderBy: { createdAt: 'desc' },
                take: limit,
                skip: offset,
            }),
            this.prisma.billingAuditLog.count({ where }),
        ]);
        return { logs, total };
    }
}
