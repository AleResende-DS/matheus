import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
@Injectable()
export class RedisService implements OnModuleDestroy {
    private readonly logger = new Logger(RedisService.name);
    private readonly client: Redis | null;
    constructor(private readonly config: ConfigService) {
        const url = this.config.get<string>('REDIS_URL');
        if (!url) {
            this.client = null;
            this.logger.warn('REDIS_URL not set. Redis features (cache/queues) are disabled.');
            return;
        }
        this.client = new Redis(url, {
            maxRetriesPerRequest: null,
            enableReadyCheck: true,
            lazyConnect: true,
        });
        this.client
            .connect()
            .then(() => this.logger.log('Redis connected'))
            .catch((err) => this.logger.error(`Redis connection failed: ${String(err?.message || err)}`));
    }
    getClient(): Redis | null {
        return this.client;
    }
    async onModuleDestroy(): Promise<void> {
        if (!this.client)
            return;
        try {
            await this.client.quit();
        }
        catch {
        }
    }
}
