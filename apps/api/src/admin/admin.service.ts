import { BadRequestException, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AdminLeadsQueryDto } from './dto/admin-leads.dto';
import { INITIAL_AI_PRICING } from '../ai/ai-pricing.constants';
@Injectable()
export class AdminService implements OnModuleInit {
    private readonly logger = new Logger(AdminService.name);
    constructor(private readonly prisma: PrismaService) { }
    async onModuleInit() {
        await this.seedDefaultPricing();
    }
    private async seedDefaultPricing() {
        for (const entry of INITIAL_AI_PRICING) {
            await this.prisma.aiModelPricing.upsert({
                where: {
                    provider_model: {
                        provider: entry.provider,
                        model: entry.model,
                    },
                },
                create: entry,
                update: {
                    isDefault: true,
                    supportsAudio: entry.supportsAudio,
                    audioInputPricePer1MTokens: entry.audioInputPricePer1MTokens ?? null,
                },
            });
        }
        this.logger.log(`Seeded ${INITIAL_AI_PRICING.length} default AI pricing models`);
    }
    private endOfDay(dateStr: string): Date {
        const d = new Date(dateStr);
        d.setUTCHours(23, 59, 59, 999);
        return d;
    }
    private buildDateFilter(startDate?: string, endDate?: string): {
        gte?: Date;
        lte?: Date;
    } {
        const filter: {
            gte?: Date;
            lte?: Date;
        } = {};
        if (startDate)
            filter.gte = new Date(startDate);
        if (endDate)
            filter.lte = this.endOfDay(endDate);
        return filter;
    }
    private getPreviousPeriod(startDate?: string, endDate?: string): {
        prevStart?: Date;
        prevEnd?: Date;
    } {
        if (!startDate || !endDate)
            return {};
        const start = new Date(startDate);
        const end = new Date(endDate);
        const diffMs = end.getTime() - start.getTime();
        const prevEnd = new Date(start.getTime() - 1);
        const prevStart = new Date(prevEnd.getTime() - diffMs);
        return { prevStart, prevEnd };
    }
    private static readonly ALLOWED_TRUNC_VALUES = ['day', 'week', 'month', 'year'] as const;
    private getDateTrunc(startDate?: string, endDate?: string): string {
        if (!startDate || !endDate)
            return 'day';
        const diffDays = (new Date(endDate).getTime() - new Date(startDate).getTime()) /
            (1000 * 60 * 60 * 24);
        if (diffDays <= 31)
            return 'day';
        if (diffDays <= 180)
            return 'week';
        return 'month';
    }
    private validateTrunc(trunc: string): string {
        if (!(AdminService.ALLOWED_TRUNC_VALUES as readonly string[]).includes(trunc)) {
            throw new BadRequestException(`Invalid date truncation value: "${trunc}". Allowed: ${AdminService.ALLOWED_TRUNC_VALUES.join(', ')}`);
        }
        return trunc;
    }
    async getOverview(startDate?: string, endDate?: string) {
        const dateFilter = this.buildDateFilter(startDate, endDate);
        const createdAtFilter = Object.keys(dateFilter).length
            ? { createdAt: dateFilter }
            : {};
        const { prevStart, prevEnd } = this.getPreviousPeriod(startDate, endDate);
        const [totalUsers, prevTotalUsers, billingGroups, usersWithTwoPlusResult, planSplit,] = await Promise.all([
            this.prisma.user.count({ where: createdAtFilter }),
            prevStart && prevEnd
                ? this.prisma.user.count({
                    where: { createdAt: { gte: prevStart, lte: prevEnd } },
                })
                : Promise.resolve(0),
            this.prisma.userBilling.groupBy({
                by: ['planStatus', 'trialPhase'],
                _count: true,
            }),
            this.prisma.$queryRaw<[
                {
                    count: bigint;
                }
            ]> `
        SELECT COUNT(DISTINCT c."doctorId") AS count
        FROM "consultations" c
        WHERE (SELECT COUNT(*) FROM "consultations" c2 WHERE c2."doctorId" = c."doctorId") >= 2
      `,
            this.prisma.userBilling.groupBy({
                by: ['billingInterval'],
                where: { planStatus: 'ACTIVE' },
                _count: true,
            }),
        ]);
        const usersWithTwoPlus = Number(usersWithTwoPlusResult[0]?.count ?? 0);
        let freeUsers = 0;
        let trialUsers = 0;
        let payingUsers = 0;
        let complimentaryUsers = 0;
        for (const g of billingGroups) {
            if (g.planStatus === 'ACTIVE') {
                payingUsers += g._count;
            }
            else if (g.planStatus === 'COMPLIMENTARY') {
                complimentaryUsers += g._count;
            }
            else if (g.planStatus === 'TRIAL' &&
                (g.trialPhase === 'PHASE_1' || g.trialPhase === 'PHASE_2')) {
                trialUsers += g._count;
            }
            else if (g.planStatus === 'INACTIVE' ||
                (g.planStatus === 'TRIAL' && g.trialPhase === 'NONE')) {
                freeUsers += g._count;
            }
        }
        let prevPayingUsers = 0;
        if (prevStart && prevEnd) {
            const prevBilling = await this.prisma.userBilling.count({
                where: {
                    planStatus: 'ACTIVE',
                    createdAt: { gte: prevStart, lte: prevEnd },
                },
            });
            prevPayingUsers = prevBilling;
        }
        const trunc = this.validateTrunc(this.getDateTrunc(startDate, endDate));
        const buildGrowthQuery = (table: string, alias: string) => {
            const params: unknown[] = [];
            let paramIdx = 1;
            let whereClause = 'WHERE 1=1';
            if (startDate) {
                params.push(new Date(startDate));
                whereClause += ` AND ${alias}."createdAt" >= $${paramIdx++}`;
            }
            if (endDate) {
                params.push(this.endOfDay(endDate));
                whereClause += ` AND ${alias}."createdAt" <= $${paramIdx++}`;
            }
            const sql = `SELECT date_trunc('${trunc}', ${alias}."createdAt") AS period, COUNT(*) AS count
         FROM "${table}" ${alias}
         ${whereClause}
         GROUP BY period ORDER BY period`;
            return { sql, params };
        };
        const userQ = buildGrowthQuery('user', 'u');
        const consultQ = buildGrowthQuery('consultations', 'c');
        const [userGrowth, consultationGrowth] = await Promise.all([
            this.prisma.$queryRawUnsafe<{
                period: Date;
                count: bigint;
            }[]>(userQ.sql, ...userQ.params),
            this.prisma.$queryRawUnsafe<{
                period: Date;
                count: bigint;
            }[]>(consultQ.sql, ...consultQ.params),
        ]);
        const growthData = {
            users: userGrowth.map((r) => ({
                period: r.period,
                count: Number(r.count),
            })),
            consultations: consultationGrowth.map((r) => ({
                period: r.period,
                count: Number(r.count),
            })),
        };
        const consultationMetricsRaw = await this.prisma.$queryRaw<[
            {
                longest: number;
                shortest: number;
                avg_duration: number;
            }
        ]> `
      SELECT
        MAX(EXTRACT(EPOCH FROM ("completedAt" - "startedAt"))) AS longest,
        MIN(EXTRACT(EPOCH FROM ("completedAt" - "startedAt"))) AS shortest,
        AVG(EXTRACT(EPOCH FROM ("completedAt" - "startedAt"))) AS avg_duration
      FROM "consultations"
      WHERE "completedAt" IS NOT NULL AND "startedAt" IS NOT NULL
    `;
        const avgDocsResult = await this.prisma.$queryRaw<[
            {
                avg_docs: number;
            }
        ]> `
      SELECT AVG(doc_count) AS avg_docs FROM (
        SELECT c.id, COUNT(d.id) AS doc_count
        FROM "consultations" c
        LEFT JOIN "documents" d ON d."consultationId" = c.id
        GROUP BY c.id
      ) sub
    `;
        const consultationMetrics = {
            longestDurationSec: Number(consultationMetricsRaw[0]?.longest ?? 0),
            shortestDurationSec: Number(consultationMetricsRaw[0]?.shortest ?? 0),
            avgDurationSec: Number(consultationMetricsRaw[0]?.avg_duration ?? 0),
            avgDocsPerConsultation: Number(avgDocsResult[0]?.avg_docs ?? 0),
        };
        const heatmapRaw = await this.prisma.$queryRaw<{
            dow: number;
            hour: number;
            count: bigint;
        }[]> `
      SELECT
        EXTRACT(DOW FROM "createdAt") AS dow,
        EXTRACT(HOUR FROM "createdAt") AS hour,
        COUNT(*) AS count
      FROM "consultations"
      GROUP BY dow, hour
      ORDER BY dow, hour
    `;
        const heatmap = heatmapRaw.map((r) => ({
            dow: Number(r.dow),
            hour: Number(r.hour),
            count: Number(r.count),
        }));
        const [signupCount, firstConsult, secondConsult, trialCount, payingCount] = await Promise.all([
            this.prisma.user.count(),
            this.prisma.$queryRaw<[
                {
                    count: bigint;
                }
            ]> `
          SELECT COUNT(DISTINCT "doctorId") AS count FROM "consultations"
        `,
            this.prisma.$queryRaw<[
                {
                    count: bigint;
                }
            ]> `
          SELECT COUNT(DISTINCT "doctorId") AS count
          FROM "consultations"
          WHERE "doctorId" IN (
            SELECT "doctorId" FROM "consultations" GROUP BY "doctorId" HAVING COUNT(*) >= 2
          )
        `,
            this.prisma.userBilling.count({
                where: { planStatus: 'TRIAL' },
            }),
            this.prisma.userBilling.count({
                where: { planStatus: 'ACTIVE' },
            }),
        ]);
        const funnel = {
            signup: signupCount,
            firstConsultation: Number(firstConsult[0]?.count ?? 0),
            secondConsultation: Number(secondConsult[0]?.count ?? 0),
            trial: trialCount,
            paying: payingCount,
        };
        const [monthlyCount, yearlyCount, cancelledCount, totalBillingCount, referralStats] = await Promise.all([
            this.prisma.userBilling.count({
                where: { planStatus: 'ACTIVE', billingInterval: 'MONTHLY' },
            }),
            this.prisma.userBilling.count({
                where: { planStatus: 'ACTIVE', billingInterval: 'YEARLY' },
            }),
            this.prisma.userBilling.count({
                where: { planStatus: 'CANCELLED' },
            }),
            this.prisma.userBilling.count(),
            this.prisma.referral.groupBy({
                by: ['status'],
                _count: true,
            }),
        ]);
        const churnRate = totalBillingCount > 0
            ? cancelledCount / totalBillingCount
            : 0;
        const totalReferrals = referralStats.reduce((s, r) => s + r._count, 0);
        const rewardedReferrals = referralStats.find((r) => r.status === 'REWARDED')?._count ?? 0;
        const referralConversion = totalReferrals > 0 ? rewardedReferrals / totalReferrals : 0;
        const businessMetrics = {
            monthlySubscriptions: monthlyCount,
            yearlySubscriptions: yearlyCount,
            churnRate,
            referralConversion,
        };
        return {
            kpis: {
                totalUsers,
                prevTotalUsers,
                usersWithTwoPlus,
                freeUsers,
                trialUsers,
                payingUsers,
                complimentaryUsers,
                prevPayingUsers,
            },
            planSplit: planSplit.map((p) => ({
                billingInterval: p.billingInterval,
                count: p._count,
            })),
            growthData,
            consultationMetrics,
            heatmap,
            funnel,
            businessMetrics,
        };
    }
    async getAiUsage(startDate?: string, endDate?: string) {
        const dateFilter = this.buildDateFilter(startDate, endDate);
        const createdAtFilter = Object.keys(dateFilter).length
            ? { createdAt: dateFilter }
            : {};
        const [aggregates, distinctUsers, distinctConsultations, totalMinutesRaw] = await Promise.all([
            this.prisma.aiAgentRun.aggregate({
                where: createdAtFilter,
                _sum: {
                    promptTokens: true,
                    outputTokens: true,
                    totalTokens: true,
                    costUsd: true,
                },
                _count: true,
            }),
            this.prisma.aiAgentRun.groupBy({
                by: ['userId'],
                where: createdAtFilter,
            }),
            this.prisma.aiAgentRun.groupBy({
                by: ['consultationId'],
                where: { ...createdAtFilter, consultationId: { not: null } },
            }),
            (() => {
                const params: unknown[] = [];
                let paramIdx = 1;
                let dateClause = '';
                if (startDate) {
                    params.push(new Date(startDate));
                    dateClause += ` AND "startedAt" >= $${paramIdx++}`;
                }
                if (endDate) {
                    params.push(this.endOfDay(endDate));
                    dateClause += ` AND "startedAt" <= $${paramIdx++}`;
                }
                return this.prisma.$queryRawUnsafe<[
                    {
                        total_minutes: number;
                    }
                ]>(`SELECT COALESCE(SUM(EXTRACT(EPOCH FROM ("completedAt" - "startedAt")) / 60), 0) AS total_minutes
             FROM "consultations"
             WHERE "completedAt" IS NOT NULL AND "startedAt" IS NOT NULL${dateClause}`, ...params);
            })(),
        ]);
        const totals = {
            promptTokens: aggregates._sum.promptTokens ?? 0,
            outputTokens: aggregates._sum.outputTokens ?? 0,
            totalTokens: aggregates._sum.totalTokens ?? 0,
            costUsd: aggregates._sum.costUsd ?? 0,
            totalRuns: aggregates._count,
            distinctUsers: distinctUsers.length,
            distinctConsultations: distinctConsultations.length,
            totalConsultationMinutes: Number(totalMinutesRaw[0]?.total_minutes ?? 0),
        };
        const perAgentRaw = await this.prisma.aiAgentRun.groupBy({
            by: ['agent'],
            where: createdAtFilter,
            _sum: {
                promptTokens: true,
                outputTokens: true,
                totalTokens: true,
                costUsd: true,
            },
            _count: true,
        });
        const perAgent = perAgentRaw.map((r) => ({
            agent: r.agent,
            promptTokens: r._sum.promptTokens ?? 0,
            outputTokens: r._sum.outputTokens ?? 0,
            totalTokens: r._sum.totalTokens ?? 0,
            costUsd: r._sum.costUsd ?? 0,
            count: r._count,
        }));
        const trunc = this.validateTrunc(this.getDateTrunc(startDate, endDate));
        const tsParams: unknown[] = [];
        let tsParamIdx = 1;
        let tsWhereClause = 'WHERE 1=1';
        if (startDate) {
            tsParams.push(new Date(startDate));
            tsWhereClause += ` AND "createdAt" >= $${tsParamIdx++}`;
        }
        if (endDate) {
            tsParams.push(this.endOfDay(endDate));
            tsWhereClause += ` AND "createdAt" <= $${tsParamIdx++}`;
        }
        const timeSeriesRaw = await this.prisma.$queryRawUnsafe<{
            period: Date;
            tokens: bigint;
            cost: number;
        }[]>(`SELECT date_trunc('${trunc}', "createdAt") AS period,
              COALESCE(SUM("totalTokens"), 0) AS tokens,
              COALESCE(SUM("costUsd"), 0) AS cost
       FROM "ai_agent_runs"
       ${tsWhereClause}
       GROUP BY period ORDER BY period`, ...tsParams);
        const timeSeries = timeSeriesRaw.map((r) => ({
            period: r.period,
            tokens: Number(r.tokens),
            cost: Number(r.cost),
        }));
        const errorRatesRaw = await this.prisma.aiAgentRun.groupBy({
            by: ['agent', 'status'],
            where: createdAtFilter,
            _count: true,
        });
        const agentTotals: Record<string, number> = {};
        const agentErrors: Record<string, number> = {};
        for (const r of errorRatesRaw) {
            agentTotals[r.agent] = (agentTotals[r.agent] ?? 0) + r._count;
            if (r.status === 'ERROR') {
                agentErrors[r.agent] = (agentErrors[r.agent] ?? 0) + r._count;
            }
        }
        const errorRates = Object.keys(agentTotals).map((agent) => ({
            agent,
            total: agentTotals[agent],
            errors: agentErrors[agent] ?? 0,
            errorRate: agentTotals[agent] > 0
                ? ((agentErrors[agent] ?? 0) / agentTotals[agent]) * 100
                : 0,
        }));
        const docTypesRaw = await this.prisma.document.groupBy({
            by: ['type'],
            where: Object.keys(createdAtFilter).length
                ? { createdAt: createdAtFilter.createdAt }
                : undefined,
            _count: true,
        });
        const docTypes = docTypesRaw.map((r) => ({
            type: r.type,
            count: r._count,
        }));
        return {
            totals,
            perAgent,
            timeSeries: { truncate: trunc, data: timeSeries },
            errorRates,
            docTypes,
        };
    }
    async getLeads(dto: AdminLeadsQueryDto) {
        const { search, status, specialty, consultationsRange, page = 1, pageSize = 20, sortBy = 'createdAt', sortOrder = 'desc', } = dto;
        const where: Prisma.UserWhereInput = {};
        if (search) {
            where.OR = [
                { name: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
                { phone: { contains: search, mode: 'insensitive' } },
            ];
        }
        if (status) {
            switch (status) {
                case 'paying':
                    where.billing = { planStatus: 'ACTIVE' };
                    break;
                case 'trial':
                    where.billing = { planStatus: 'TRIAL', trialPhase: 'PHASE_2' };
                    break;
                case 'free_phase1':
                    where.billing = { planStatus: 'TRIAL', trialPhase: 'PHASE_1' };
                    break;
                case 'free':
                    where.billing = { planStatus: 'INACTIVE', trialPhase: 'NONE' };
                    break;
                case 'cancelled':
                    where.billing = { planStatus: 'CANCELLED' };
                    break;
                case 'complimentary':
                    where.billing = { planStatus: 'COMPLIMENTARY' };
                    break;
            }
        }
        if (specialty) {
            where.specialty = specialty;
        }
        let orderBy: Prisma.UserOrderByWithRelationInput = { createdAt: sortOrder };
        if (sortBy === 'name') {
            orderBy = { name: sortOrder };
        }
        const skip = (page - 1) * pageSize;
        const [users, total] = await Promise.all([
            this.prisma.user.findMany({
                where,
                include: {
                    billing: true,
                    _count: { select: { consultations: true } },
                },
                orderBy,
                skip,
                take: pageSize,
            }),
            this.prisma.user.count({ where }),
        ]);
        let filtered = users;
        if (consultationsRange) {
            const [minStr, maxStr] = consultationsRange.split('-');
            const min = parseInt(minStr, 10) || 0;
            const max = maxStr ? parseInt(maxStr, 10) : Infinity;
            filtered = users.filter((u) => u._count.consultations >= min && u._count.consultations <= max);
        }
        if (sortBy === 'consultations') {
            filtered.sort((a, b) => {
                const diff = a._count.consultations - b._count.consultations;
                return sortOrder === 'asc' ? diff : -diff;
            });
        }
        const data = filtered.map((u) => ({
            id: u.id,
            name: u.name,
            email: u.email,
            phone: u.phone,
            specialty: u.specialty,
            createdAt: u.createdAt,
            consultations: u._count.consultations,
            planStatus: u.billing?.planStatus ?? null,
            trialPhase: u.billing?.trialPhase ?? null,
            billingInterval: u.billing?.billingInterval ?? null,
            cancelledAt: u.billing?.cancelledAt ?? null,
        }));
        return { data, total, page, pageSize };
    }
    async getSpecialties(): Promise<string[]> {
        const result = await this.prisma.user.findMany({
            where: { specialty: { not: null } },
            select: { specialty: true },
            distinct: ['specialty'],
            orderBy: { specialty: 'asc' },
        });
        return result.map((r) => r.specialty!).filter(Boolean);
    }
    async getPricing() {
        return this.prisma.aiModelPricing.findMany({
            orderBy: [{ provider: 'asc' }, { model: 'asc' }],
        });
    }
    async createPricing(data: {
        provider: string;
        model: string;
        inputPricePer1MTokens: number;
        outputPricePer1MTokens: number;
        audioInputPricePer1MTokens?: number;
        supportsAudio?: boolean;
        isDefault?: boolean;
    }) {
        return this.prisma.aiModelPricing.create({ data });
    }
    async updatePricing(id: string, data: {
        inputPricePer1MTokens?: number;
        outputPricePer1MTokens?: number;
        audioInputPricePer1MTokens?: number;
        supportsAudio?: boolean;
        isActive?: boolean;
    }) {
        return this.prisma.aiModelPricing.update({ where: { id }, data });
    }
    async deletePricing(id: string) {
        const model = await this.prisma.aiModelPricing.findUnique({
            where: { id },
        });
        if (model?.isDefault) {
            throw new BadRequestException('Cannot delete default models');
        }
        return this.prisma.aiModelPricing.delete({ where: { id } });
    }
    async getUnknownModels() {
        const result = await this.prisma.aiAgentRun.groupBy({
            by: ['provider', 'model'],
            where: { costUsd: null },
            _count: true,
        });
        return result.map((r) => ({
            provider: r.provider,
            model: r.model,
            count: r._count,
        }));
    }
    async backfillCosts() {
        const pricingList = await this.prisma.aiModelPricing.findMany({
            where: { isActive: true },
        });
        const pricingMap = new Map<string, {
            inputPricePer1M: number;
            outputPricePer1M: number;
            audioInputPricePer1M: number | null;
            supportsAudio: boolean;
        }>();
        for (const p of pricingList) {
            pricingMap.set(`${p.provider}::${p.model}`, {
                inputPricePer1M: p.inputPricePer1MTokens,
                outputPricePer1M: p.outputPricePer1MTokens,
                audioInputPricePer1M: p.audioInputPricePer1MTokens,
                supportsAudio: p.supportsAudio,
            });
        }
        const runs = await this.prisma.aiAgentRun.findMany({
            where: { costUsd: null },
            select: {
                id: true,
                provider: true,
                model: true,
                promptTokens: true,
                outputTokens: true,
                audioSeconds: true,
            },
        });
        let updated = 0;
        let skipped = 0;
        for (const run of runs) {
            const key = `${run.provider}::${run.model}`;
            const pricing = pricingMap.get(key);
            if (!pricing || run.promptTokens == null || run.outputTokens == null) {
                skipped++;
                continue;
            }
            let costUsd: number;
            if (pricing.supportsAudio &&
                pricing.audioInputPricePer1M != null &&
                run.audioSeconds &&
                run.audioSeconds > 0) {
                const audioTokens = run.audioSeconds * 32;
                const textInputTokens = Math.max(0, run.promptTokens - audioTokens);
                costUsd =
                    (textInputTokens * pricing.inputPricePer1M +
                        audioTokens * pricing.audioInputPricePer1M +
                        run.outputTokens * pricing.outputPricePer1M) /
                        1000000;
            }
            else {
                costUsd =
                    (run.promptTokens * pricing.inputPricePer1M +
                        run.outputTokens * pricing.outputPricePer1M) /
                        1000000;
            }
            await this.prisma.aiAgentRun.update({
                where: { id: run.id },
                data: { costUsd },
            });
            updated++;
        }
        this.logger.log(`Backfill complete: ${updated} updated, ${skipped} skipped`);
        return { updated, skipped };
    }
    async grantComplimentary(userId: string, expiresAt?: string | null, reason?: string) {
        const billing = await this.prisma.userBilling.findUnique({
            where: { id: userId },
            select: { planStatus: true },
        });
        if (!billing) {
            throw new BadRequestException('User billing record not found');
        }
        const data: Prisma.UserBillingUpdateInput = {
            planStatus: 'COMPLIMENTARY',
            complimentaryExpiresAt: expiresAt ? new Date(`${expiresAt}T12:00:00`) : null,
        };
        await this.prisma.userBilling.update({
            where: { id: userId },
            data,
        });
        this.logger.log(`Complimentary access granted to user ${userId}` +
            (expiresAt ? ` until ${expiresAt}` : ' (permanent)') +
            (reason ? ` — reason: ${reason}` : ''));
        return { success: true, userId, expiresAt: expiresAt ?? null };
    }
    async revokeComplimentary(userId: string) {
        const billing = await this.prisma.userBilling.findUnique({
            where: { id: userId },
            select: { planStatus: true },
        });
        if (!billing) {
            throw new BadRequestException('User billing record not found');
        }
        if (billing.planStatus !== 'COMPLIMENTARY') {
            throw new BadRequestException('User is not on complimentary access');
        }
        await this.prisma.userBilling.update({
            where: { id: userId },
            data: {
                planStatus: 'TRIAL',
                trialPhase: 'PHASE_1',
                complimentaryExpiresAt: null,
            },
        });
        this.logger.log(`Complimentary access revoked for user ${userId}`);
        return { success: true, userId };
    }
}
