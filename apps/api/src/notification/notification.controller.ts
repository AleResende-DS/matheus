import { Controller, Get, Patch, Param, Req, Res, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { NotificationService } from './notification.service';
import { NotificationEventsService } from './notification-events.service';
import { CurrentUserId } from '../common/decorators/current-user.decorator';
import { SkipSubscriptionCheck } from '../billing/guards/subscription.guard';
import { NoTransform } from '../common/decorators/no-transform.decorator';
@ApiTags('notifications')
@Controller('notifications')
@SkipSubscriptionCheck()
export class NotificationController {
    constructor(private readonly notificationService: NotificationService, private readonly eventsService: NotificationEventsService) { }
    @Get()
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Get my notifications' })
    findAll(
    @CurrentUserId()
    userId: string) {
        return this.notificationService.findByUser(userId);
    }
    @Get('unread-count')
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Get unread notification count' })
    unreadCount(
    @CurrentUserId()
    userId: string) {
        return this.notificationService.unreadCount(userId);
    }
    @Get('events')
    @NoTransform()
    @ApiBearerAuth()
    @ApiOperation({ summary: 'SSE stream for real-time notifications' })
    async streamEvents(
    @CurrentUserId()
    userId: string, 
    @Req()
    req: Request, 
    @Res()
    res: Response) {
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.setHeader('X-Accel-Buffering', 'no');
        res.flushHeaders();
        res.write(`data: ${JSON.stringify({ type: 'connected' })}\n\n`);
        const cleanup = this.eventsService.register(userId, res);
        const pingInterval = setInterval(() => {
            try {
                res.write(`data: ${JSON.stringify({ type: 'ping' })}\n\n`);
            }
            catch {
                clearInterval(pingInterval);
            }
        }, 30000);
        req.on('close', () => {
            clearInterval(pingInterval);
            cleanup();
        });
    }
    @Patch('read-all')
    @ApiBearerAuth()
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({ summary: 'Mark all notifications as read' })
    async markAllRead(
    @CurrentUserId()
    userId: string) {
        await this.notificationService.markAllRead(userId);
    }
    @Patch(':id/read')
    @ApiBearerAuth()
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({ summary: 'Mark notification as read' })
    async markRead(
    @Param('id')
    id: string, 
    @CurrentUserId()
    userId: string) {
        await this.notificationService.markRead(id, userId);
    }
}
