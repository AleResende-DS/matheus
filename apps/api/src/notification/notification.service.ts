import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationEventsService } from './notification-events.service';
interface CreateNotificationDto {
    userId: string;
    type: string;
    title: string;
    body: string;
}
@Injectable()
export class NotificationService {
    constructor(private prisma: PrismaService, private eventsService: NotificationEventsService) { }
    async create(data: CreateNotificationDto) {
        const notification = await this.prisma.$transaction(async (tx) => {
            const live = await tx.user.updateMany({
                where: {
                    id: data.userId,
                    anonymizedAt: null,
                    finalizationStartedAt: null,
                    deletionRequestedAt: null,
                    OR: [
                        { deletionScheduledAt: null },
                        { deletionScheduledAt: { gt: new Date() } },
                    ],
                },
                data: { updatedAt: new Date() },
            });
            if (live.count === 0) {
                return null;
            }
            return tx.notification.create({ data });
        });
        if (!notification)
            return null;
        this.eventsService.emit(data.userId, {
            type: 'notification_created',
            data: notification,
        });
        return notification;
    }
    async findByUser(userId: string) {
        return this.prisma.notification.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' },
            take: 50,
        });
    }
    async markRead(id: string, userId: string) {
        return this.prisma.notification.updateMany({
            where: { id, userId, readAt: null },
            data: { readAt: new Date() },
        });
    }
    async markAllRead(userId: string) {
        return this.prisma.notification.updateMany({
            where: { userId, readAt: null },
            data: { readAt: new Date() },
        });
    }
    async unreadCount(userId: string): Promise<number> {
        return this.prisma.notification.count({
            where: { userId, readAt: null },
        });
    }
}
