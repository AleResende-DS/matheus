import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
@Injectable()
export class DataRetentionScheduler {
    private readonly logger = new Logger(DataRetentionScheduler.name);
    private running = false;
    constructor(private readonly prisma: PrismaService, private readonly config: ConfigService) { }
    @Cron(CronExpression.EVERY_DAY_AT_3AM)
    async runDaily() {
        if (this.running)
            return;
        this.running = true;
        try {
            await this.pruneUserSessions();
        }
        catch (err: any) {
            this.logger.error(`Retention job failed: ${String(err?.message || err)}`, err?.stack);
        }
        finally {
            this.running = false;
        }
    }
    private parseDays(envKey: string, defaultDays: number): number {
        const raw = this.config.get<string>(envKey);
        const parsed = raw != null ? Number(raw) : defaultDays;
        if (!Number.isFinite(parsed))
            return defaultDays;
        return Math.max(0, Math.floor(parsed));
    }
    private daysAgo(days: number): Date {
        return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    }
    private async pruneUserSessions() {
        const days = this.parseDays('RETENTION_USER_SESSIONS_DAYS', 30);
        if (days === 0)
            return;
        const cutoff = this.daysAgo(days);
        const result = await this.prisma.session.deleteMany({
            where: {
                expiresAt: { lt: cutoff },
            },
        });
        if (result.count > 0) {
            this.logger.log(`Pruned sessions: ${result.count} (cutoff=${cutoff.toISOString()})`);
        }
    }
}
