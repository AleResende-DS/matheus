import { Injectable, Logger } from '@nestjs/common';
import { Response } from 'express';
export type NotificationEventType = 'connected' | 'notification_created' | 'consultation_created' | 'ping';
export interface NotificationEvent {
    type: NotificationEventType;
    data?: unknown;
}
@Injectable()
export class NotificationEventsService {
    private readonly logger = new Logger(NotificationEventsService.name);
    private readonly clients = new Map<string, Set<Response>>();
    register(userId: string, res: Response): () => void {
        if (!this.clients.has(userId)) {
            this.clients.set(userId, new Set());
        }
        this.clients.get(userId)!.add(res);
        this.logger.debug(`SSE client registered for user ${userId} (total: ${this.clients.get(userId)!.size})`);
        return () => {
            const set = this.clients.get(userId);
            if (set) {
                set.delete(res);
                if (set.size === 0)
                    this.clients.delete(userId);
            }
            this.logger.debug(`SSE client unregistered for user ${userId}`);
        };
    }
    emit(userId: string, event: NotificationEvent): void {
        const clients = this.clients.get(userId);
        if (!clients || clients.size === 0)
            return;
        const payload = `data: ${JSON.stringify(event)}\n\n`;
        const dead: Response[] = [];
        for (const res of clients) {
            try {
                res.write(payload);
            }
            catch {
                dead.push(res);
            }
        }
        const delivered = clients.size - dead.length;
        for (const res of dead)
            clients.delete(res);
        if (clients.size === 0)
            this.clients.delete(userId);
        this.logger.debug(`Emitted ${event.type} to ${delivered} client(s) for user ${userId}`);
    }
}
