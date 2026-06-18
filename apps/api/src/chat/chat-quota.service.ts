import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BILLING_CONSTANTS } from '../billing/billing.constants';
export type QuotaResult = {
    allowed: true;
    remaining?: number;
} | {
    allowed: false;
    reason: string;
};
@Injectable()
export class ChatQuotaService {
    constructor(private readonly prisma: PrismaService) { }
    async canSendMessage(userId: string): Promise<QuotaResult> {
        const billing = await this.prisma.userBilling.findUnique({
            where: { id: userId },
            select: { planStatus: true, trialPhase: true },
        });
        const status = billing?.planStatus ?? 'TRIAL';
        if (status === 'ACTIVE' || status === 'COMPLIMENTARY') {
            return { allowed: true };
        }
        if (status === 'CANCELLED' || status === 'PAST_DUE' || status === 'INACTIVE') {
            return { allowed: false, reason: 'Seu plano está inativo. Reative para usar o assistente.' };
        }
        if (billing?.trialPhase === 'PHASE_2') {
            return { allowed: true };
        }
        const startOfMonth = new Date();
        startOfMonth.setDate(1);
        startOfMonth.setHours(0, 0, 0, 0);
        const used = await this.prisma.chatMessage.count({
            where: {
                session: { userId },
                role: 'user',
                createdAt: { gte: startOfMonth },
            },
        });
        const limit = BILLING_CONSTANTS.CHAT_MONTHLY_LIMIT_TRIAL;
        if (used >= limit) {
            return {
                allowed: false,
                reason: `Você atingiu o limite de ${limit} mensagens/mês do plano gratuito. Assine para continuar usando o assistente.`,
            };
        }
        return { allowed: true, remaining: limit - used };
    }
}
