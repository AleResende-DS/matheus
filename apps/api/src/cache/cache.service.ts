import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';
@Injectable()
export class CacheService {
    private readonly logger = new Logger(CacheService.name);
    constructor(private readonly redis: RedisService) { }
    async getJson<T>(key: string): Promise<T | null> {
        const client = this.redis.getClient();
        if (!client)
            return null;
        try {
            const raw = await client.get(key);
            if (!raw)
                return null;
            return JSON.parse(raw) as T;
        }
        catch (err: any) {
            this.logger.warn(`Cache get failed (key=${key}): ${String(err?.message || err)}`);
            return null;
        }
    }
    async setJson(key: string, value: unknown, ttlSeconds: number): Promise<void> {
        const client = this.redis.getClient();
        if (!client)
            return;
        try {
            const raw = JSON.stringify(value);
            if (ttlSeconds > 0) {
                await client.set(key, raw, 'EX', ttlSeconds);
            }
            else {
                await client.set(key, raw);
            }
        }
        catch (err: any) {
            this.logger.warn(`Cache set failed (key=${key}): ${String(err?.message || err)}`);
        }
    }
    async remember<T>(key: string, ttlSeconds: number, factory: () => Promise<T>): Promise<T> {
        const cached = await this.getJson<T>(key);
        if (cached !== null)
            return cached;
        const fresh = await factory();
        await this.setJson(key, fresh, ttlSeconds);
        return fresh;
    }
}
