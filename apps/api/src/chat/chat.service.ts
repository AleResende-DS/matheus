import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
export interface ConsultationContext {
    consultationId: string;
    context: string;
    relevantInfo: string | null;
    documentAlerts: unknown;
    documents: Array<{
        type: string;
        markdown: string;
    }>;
}
@Injectable()
export class ChatService {
    constructor(private readonly prisma: PrismaService) { }
    async getOrCreateSession(consultationId: string, userId: string) {
        return this.prisma.$transaction(async (tx) => {
            await this.prisma.assertUserWritable(tx, userId);
            return tx.chatSession.upsert({
                where: { consultationId_userId: { consultationId, userId } },
                create: { consultationId, userId },
                update: {},
            });
        });
    }
    async saveMessage(sessionId: string, role: string, content: string, toolCalls?: unknown, toolResults?: unknown) {
        return this.prisma.chatMessage.create({
            data: {
                sessionId,
                role,
                content,
                ...(toolCalls ? { toolCalls } : {}),
                ...(toolResults ? { toolResults } : {}),
            },
        });
    }
    async getHistory(consultationId: string, userId: string) {
        const session = await this.prisma.chatSession.findUnique({
            where: { consultationId_userId: { consultationId, userId } },
        });
        if (!session)
            return [];
        return this.prisma.chatMessage.findMany({
            where: { sessionId: session.id },
            orderBy: { createdAt: 'asc' },
            select: {
                id: true,
                role: true,
                content: true,
                toolCalls: true,
                toolResults: true,
                createdAt: true,
            },
        });
    }
    async loadConsultationContext(consultationId: string, userId: string): Promise<ConsultationContext> {
        const consultation = await this.prisma.consultation.findFirst({
            where: { id: consultationId, doctorId: userId },
            select: {
                id: true,
                transcriptionText: true,
                relevantInfo: true,
                documentAlerts: true,
                documents: {
                    select: { type: true, markdown: true },
                },
            },
        });
        if (!consultation) {
            throw new NotFoundException('Consulta não encontrada');
        }
        return {
            consultationId: consultation.id,
            context: consultation.transcriptionText || '',
            relevantInfo: consultation.relevantInfo ?? null,
            documentAlerts: consultation.documentAlerts,
            documents: consultation.documents.map((d: {
                type: string;
                markdown: string | null;
            }) => ({
                type: d.type,
                markdown: d.markdown || '',
            })),
        };
    }
    async clearSession(sessionId: string) {
        await this.prisma.chatMessage.deleteMany({
            where: { sessionId },
        });
        await this.prisma.chatSession.update({
            where: { id: sessionId },
            data: { messageCount: 0 },
        });
    }
}
