import { Body, Controller, Logger, Post, Req, Res } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { ChatCompletionUseCase } from '../../application/use-cases/chat-completion.usecase';
import { ChatCompletionDto } from './dto/chat-completion.dto';
@ApiTags('chat')
@Controller('chat')
export class ChatAgentController {
    private readonly logger = new Logger(ChatAgentController.name);
    constructor(private readonly chatCompletion: ChatCompletionUseCase) { }
    @Post('completion')
    @ApiOperation({ summary: 'Chat completion with streaming (interno)' })
    async completion(
    @Body()
    dto: ChatCompletionDto, 
    @Req()
    req: Request, 
    @Res()
    res: Response) {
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
            const stream = this.chatCompletion.execute({
                consultationId: dto.consultationId,
                userId: dto.userId,
                message: dto.message,
                history: dto.history,
                context: dto.context,
            });
            for await (const event of stream) {
                if (closed)
                    return;
                res.write(`data: ${JSON.stringify(event)}\n\n`);
            }
            res.end();
        }
        catch (err: unknown) {
            this.logger.error('Chat completion stream failed', err instanceof Error ? err.stack : err);
            if (!closed) {
                res.write(`data: ${JSON.stringify({ type: 'error', error: 'Falha no agente' })}\n\n`);
                res.end();
            }
        }
    }
}
