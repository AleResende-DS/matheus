import { Injectable, Logger } from '@nestjs/common';
import { Response } from 'express';
export type ConsultationEventType = 'connected' | 'transcription_updated' | 'relevant_file_processed' | 'ping';
export interface ConsultationEvent {
    type: ConsultationEventType;
    data?: unknown;
}
@Injectable()
export class ConsultationEventsService {
    private readonly logger = new Logger(ConsultationEventsService.name);
    private readonly clients = new Map<string, Set<Response>>();
    register(consultationId: string, res: Response): () => void {
        if (!this.clients.has(consultationId)) {
            this.clients.set(consultationId, new Set());
        }
        this.clients.get(consultationId)!.add(res);
        this.logger.debug(`SSE client registered for consultation ${consultationId} (total: ${this.clients.get(consultationId)!.size})`);
        return () => {
            const set = this.clients.get(consultationId);
            if (set) {
                set.delete(res);
                if (set.size === 0)
                    this.clients.delete(consultationId);
            }
            this.logger.debug(`SSE client unregistered from consultation ${consultationId}`);
        };
    }
    emit(consultationId: string, event: ConsultationEvent): void {
        const clients = this.clients.get(consultationId);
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
        for (const res of dead)
            clients.delete(res);
        if (clients.size === 0)
            this.clients.delete(consultationId);
        this.logger.debug(`Emitted ${event.type} to ${clients.size} client(s) for consultation ${consultationId}`);
    }
}
