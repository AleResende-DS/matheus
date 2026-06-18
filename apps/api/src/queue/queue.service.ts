import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { Queue } from 'bullmq';
import { RedisService } from '../redis/redis.service';
import type { QueueName } from './queue.constants';
@Injectable()
export class QueueService implements OnModuleDestroy {
    private readonly logger = new Logger(QueueService.name);
    private readonly queues = new Map<string, Queue>();
    constructor(private readonly redis: RedisService) { }
    getQueue(name: QueueName): Queue | null {
        const client = this.redis.getClient();
        if (!client)
            return null;
        const existing = this.queues.get(name);
        if (existing)
            return existing;
        const queue = new Queue(name, {
            connection: client as any,
            defaultJobOptions: {
                removeOnComplete: true,
                removeOnFail: 100,
            },
        });
        this.queues.set(name, queue);
        this.logger.log(`Queue ready: ${name}`);
        return queue;
    }
    async onModuleDestroy(): Promise<void> {
        const list = Array.from(this.queues.values());
        await Promise.allSettled(list.map((q) => q.close()));
    }
}
