import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
export type RecordAiAgentRunInput = {
    userId?: string | null;
    consultationId?: string | null;
    agent: string;
    status: string;
    durationMs?: number | null;
    provider?: string | null;
    model?: string | null;
    promptId?: string | null;
    promptVersion?: number | null;
    promptTokens?: number | null;
    outputTokens?: number | null;
    totalTokens?: number | null;
    audioSeconds?: number | null;
    warnings?: unknown;
    meta?: unknown;
    errorMessage?: string | null;
};
@Injectable()
export class AiAgentRunService {
    private readonly logger = new Logger(AiAgentRunService.name);
    private pricingCache: Map<string, any> | null = null;
    private pricingCacheExpiry = 0;
    constructor(private readonly prisma: PrismaService) { }
    private async getPricing(): Promise<Map<string, any>> {
        const now = Date.now();
        if (this.pricingCache && now < this.pricingCacheExpiry) {
            return this.pricingCache;
        }
        const pricing = await this.prisma.aiModelPricing.findMany({
            where: { isActive: true },
        });
        this.pricingCache = new Map(pricing.map((p) => [`${p.provider}:${p.model}`, p]));
        this.pricingCacheExpiry = now + 5 * 60000;
        return this.pricingCache;
    }
    private async calculateCost(provider: string | null, model: string | null, promptTokens: number | null, outputTokens: number | null, audioSeconds: number | null): Promise<number | null> {
        if (!provider || !model)
            return null;
        try {
            const pricing = await this.getPricing();
            const price = pricing.get(`${provider}:${model}`);
            if (!price)
                return null;
            const totalPromptTokens = promptTokens ?? 0;
            const totalOutputTokens = outputTokens ?? 0;
            if (price.supportsAudio &&
                price.audioInputPricePer1MTokens != null &&
                audioSeconds &&
                audioSeconds > 0) {
                const audioTokens = audioSeconds * 32;
                const textInputTokens = Math.max(0, totalPromptTokens - audioTokens);
                return ((textInputTokens * price.inputPricePer1MTokens +
                    audioTokens * price.audioInputPricePer1MTokens +
                    totalOutputTokens * price.outputPricePer1MTokens) /
                    1000000);
            }
            return ((totalPromptTokens * price.inputPricePer1MTokens +
                totalOutputTokens * price.outputPricePer1MTokens) /
                1000000);
        }
        catch {
            return null;
        }
    }
    async recordRunSafe(input: RecordAiAgentRunInput): Promise<void> {
        try {
            await this.recordRun(input);
        }
        catch (error: any) {
            const scope = input.consultationId
                ? `consultationId=${input.consultationId}`
                : 'no-scope-id';
            this.logger.warn(`Failed to record AI agent run (agent=${input.agent}, status=${input.status}, ${scope}): ${String(error?.message || error)}`);
        }
    }
    private async recordRun(input: RecordAiAgentRunInput): Promise<void> {
        const costUsd = await this.calculateCost(input.provider ?? null, input.model ?? null, input.promptTokens ?? null, input.outputTokens ?? null, input.audioSeconds ?? null);
        const userId = input.userId!;
        await this.prisma.$transaction(async (tx) => {
            const live = await tx.user.updateMany({
                where: {
                    id: userId,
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
            const isLive = live.count > 0;
            await tx.aiAgentRun.create({
                data: {
                    userId,
                    consultationId: input.consultationId ?? null,
                    agent: input.agent,
                    status: input.status as any,
                    durationMs: input.durationMs ?? null,
                    provider: input.provider ?? null,
                    model: input.model ?? null,
                    promptId: input.promptId ?? null,
                    promptVersion: input.promptVersion ?? null,
                    promptTokens: input.promptTokens ?? null,
                    outputTokens: input.outputTokens ?? null,
                    totalTokens: input.totalTokens ?? null,
                    audioSeconds: input.audioSeconds ?? null,
                    warnings: isLive && input.warnings != null ? (input.warnings as any) : undefined,
                    meta: isLive && input.meta != null ? (input.meta as any) : undefined,
                    errorMessage: isLive ? truncate(input.errorMessage ?? null, 2000) : null,
                    costUsd,
                },
            });
        });
    }
}
function truncate(value: string | null, max: number): string | null {
    if (!value)
        return null;
    if (value.length <= max)
        return value;
    return `${value.slice(0, max - 1)}…`;
}
