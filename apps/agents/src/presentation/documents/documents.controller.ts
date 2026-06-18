import { Body, Controller, Logger, Post, Req, Res } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { GenerateMarkdownDocumentUseCase } from '../../application/use-cases/generate-markdown-document.usecase';
import { ImproveMarkdownDocumentUseCase } from '../../application/use-cases/improve-markdown-document.usecase';
import { GenerateStructuredDocumentUseCase } from '../../application/use-cases/generate-structured-document.usecase';
import { GenerateMarkdownDocumentDto } from './dto/generate-markdown-document.dto';
import { ImproveMarkdownDocumentDto } from './dto/improve-markdown-document.dto';
import { GenerateStructuredDocumentDto } from './dto/generate-structured-document.dto';
@ApiTags('documents')
@Controller('documents')
export class DocumentsController {
    private readonly logger = new Logger(DocumentsController.name);
    constructor(private readonly generateMarkdown: GenerateMarkdownDocumentUseCase, private readonly improveMarkdown: ImproveMarkdownDocumentUseCase, private readonly generateStructured: GenerateStructuredDocumentUseCase) { }
    @Post('generate')
    @ApiOperation({ summary: 'Gerar documento em Markdown a partir de um template (interno)' })
    async generate(
    @Body()
    dto: GenerateMarkdownDocumentDto) {
        return this.generateMarkdown.execute({
            consultationId: dto.consultationId,
            templatePrompt: dto.templatePrompt,
            transcription: dto.transcription,
            relevantInfo: dto.relevantInfo,
        });
    }
    @Post('generate-stream')
    @ApiOperation({ summary: 'Gerar documento em Markdown com streaming SSE (interno)' })
    async generateStream(
    @Body()
    dto: GenerateMarkdownDocumentDto, 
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
            const stream = this.generateMarkdown.executeStream({
                consultationId: dto.consultationId,
                templatePrompt: dto.templatePrompt,
                transcription: dto.transcription,
                relevantInfo: dto.relevantInfo,
            });
            for await (const event of stream) {
                if (closed)
                    return;
                res.write(`data: ${JSON.stringify(event)}\n\n`);
            }
            res.end();
        }
        catch (err: unknown) {
            this.logger.error('generateStream failed', err instanceof Error ? err.stack : err);
            if (!closed) {
                res.write(`data: ${JSON.stringify({ type: 'error', error: 'Falha ao gerar documento' })}\n\n`);
                res.end();
            }
        }
    }
    @Post('improve')
    @ApiOperation({ summary: 'Melhorar documento em Markdown (interno)' })
    async improve(
    @Body()
    dto: ImproveMarkdownDocumentDto) {
        return this.improveMarkdown.execute({
            consultationId: dto.consultationId,
            markdown: dto.markdown,
            instructions: dto.instructions,
        });
    }
    @Post('generate-structured')
    @ApiOperation({ summary: 'Gerar documento estruturado (interno)' })
    async generateStructuredDocument(
    @Body()
    dto: GenerateStructuredDocumentDto) {
        return this.generateStructured.execute({
            consultationId: dto.consultationId,
            documentType: dto.documentType,
            transcription: dto.transcription,
            relevantInfo: dto.relevantInfo,
        });
    }
}
