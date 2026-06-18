import { Controller, Get, Post, Delete, Param, Body, Req, Res, ForbiddenException, Logger, } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { ChatService } from './chat.service';
import { ChatQuotaService } from './chat-quota.service';
import { AgentsClient } from '../ai/agents.client';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { NoTransform } from '../common/decorators/no-transform.decorator';
import { SkipSubscriptionCheck } from '../billing/guards/subscription.guard';
import { SendMessageDto } from './dto/send-message.dto';
@ApiTags('chat')
@ApiBearerAuth()
@Controller('chat')
export class ChatController {
    private readonly logger = new Logger(ChatController.name);
    constructor(private readonly chatService: ChatService, private readonly chatQuotaService: ChatQuotaService, private readonly agentsClient: AgentsClient) { }
    @Get(':consultationId/history')
    @ApiOperation({ summary: 'Get chat history for a consultation' })
    async getHistory(
    @CurrentUser('id')
    userId: string, 
    @Param('consultationId')
    consultationId: string) {
        return this.chatService.getHistory(consultationId, userId);
    }
    @Post(':consultationId/messages')
    @NoTransform()
    @SkipSubscriptionCheck()
    @ApiOperation({ summary: 'Send a message and stream the assistant response via SSE' })
    async sendMessage(
    @CurrentUser('id')
    userId: string, 
    @Param('consultationId')
    consultationId: string, 
    @Body()
    dto: SendMessageDto, 
    @Req()
    req: Request, 
    @Res()
    res: Response) {
        const quota = await this.chatQuotaService.canSendMessage(userId);
        if (!quota.allowed) {
            throw new ForbiddenException(quota.reason);
        }
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.setHeader('X-Accel-Buffering', 'no');
        res.flushHeaders();
        let closed = false;
        req.on('close', () => {
            closed = true;
        });
        try {
            const consultationCtx = await this.chatService.loadConsultationContext(consultationId, userId);
            const session = await this.chatService.getOrCreateSession(consultationId, userId);
            await this.chatService.saveMessage(session.id, 'user', dto.message);
            const history = await this.chatService.getHistory(consultationId, userId);
            const historyForAgent = history.map((m) => ({
                role: m.role,
                content: m.content,
            }));
            const agentStream = this.agentsClient.chatCompletionStream({
                consultationId,
                userId,
                message: dto.message,
                history: historyForAgent,
                context: {
                    consultationContext: consultationCtx.context,
                    relevantInfo: consultationCtx.relevantInfo,
                    documentAlerts: consultationCtx.documentAlerts,
                    documents: consultationCtx.documents,
                },
            }, { userId, consultationId });
            let finalContent = '';
            for await (const event of agentStream) {
                if (closed)
                    return;
                if (event.type === 'tool_status') {
                    res.write(`data: ${JSON.stringify({ type: 'tool_status', tool: event.tool, label: event.label })}\n\n`);
                }
                else if (event.type === 'chunk') {
                    res.write(`data: ${JSON.stringify({ type: 'chunk', content: event.content })}\n\n`);
                }
                else if (event.type === 'done') {
                    finalContent = event.content;
                }
                else if (event.type === 'error') {
                    res.write(`data: ${JSON.stringify({ type: 'error', error: event.error })}\n\n`);
                    res.end();
                    return;
                }
            }
            if (finalContent) {
                await this.chatService.saveMessage(session.id, 'assistant', finalContent);
            }
            if (!closed) {
                res.write(`data: ${JSON.stringify({ type: 'done', content: finalContent })}\n\n`);
                res.end();
            }
        }
        catch (error: any) {
            this.logger.error(`Chat stream error for consultation ${consultationId}: ${error?.message}`, error?.stack);
            if (!closed) {
                res.write(`data: ${JSON.stringify({ type: 'error', error: 'Erro ao processar mensagem' })}\n\n`);
                res.end();
            }
        }
    }
    @Delete(':consultationId')
    @ApiOperation({ summary: 'Clear chat session for a consultation' })
    async clearSession(
    @CurrentUser('id')
    userId: string, 
    @Param('consultationId')
    consultationId: string) {
        const session = await this.chatService.getOrCreateSession(consultationId, userId);
        await this.chatService.clearSession(session.id);
        return { success: true };
    }
}
