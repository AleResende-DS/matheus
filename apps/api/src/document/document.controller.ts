import { Controller, Get, Post, Patch, Delete, Body, Param, NotFoundException, BadRequestException, Logger, Req, Res, } from '@nestjs/common';
import { Request, Response } from 'express';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { DocumentService } from './document.service';
import { ConsultationService } from '../consultation/consultation.service';
import { AgentsClient } from '../ai/agents.client';
import { CurrentUser, } from '../common/decorators/current-user.decorator';
import { GenerateMarkdownDocumentDto } from './dto/generate-markdown-document.dto';
import { CreateBlankDocumentDto } from './dto/create-blank-document.dto';
import { UpdateMarkdownDocumentDto } from './dto/update-markdown-document.dto';
import { UpdateStructuredDataDto } from './dto/update-structured-data.dto';
import { ImproveMarkdownDocumentDto } from './dto/improve-markdown-document.dto';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { IncrementTemplateUsageUseCase } from '../document-template/application/use-cases/increment-template-usage.usecase';
@ApiTags('documents')
@ApiBearerAuth()
@Controller('documents')
export class DocumentController {
    private readonly logger = new Logger(DocumentController.name);
    constructor(private readonly documentService: DocumentService, private readonly consultationService: ConsultationService, private readonly prisma: PrismaService, private readonly storageService: StorageService, private readonly agentsClient: AgentsClient, private readonly incrementTemplateUsage: IncrementTemplateUsageUseCase) { }
    @Get('consultation/:consultationId')
    @ApiOperation({ summary: 'Listar documentos de uma consulta' })
    async getByConsultation(
    @CurrentUser('id')
    userId: string, 
    @Param('consultationId')
    consultationId: string) {
        await this.consultationService.findOne(userId, consultationId);
        return this.documentService.getByConsultation(consultationId);
    }
    @Get(':id')
    @ApiOperation({ summary: 'Obter detalhes de um documento' })
    async getOne(
    @CurrentUser('id')
    userId: string, 
    @Param('id')
    id: string) {
        const doc = await this.prisma.document.findUnique({
            where: { id },
            include: {
                template: {
                    select: { id: true, key: true, name: true },
                },
            },
        });
        if (!doc) {
            throw new NotFoundException('Documento não encontrado');
        }
        await this.consultationService.findOne(userId, doc.consultationId);
        return doc;
    }
    @Get(':id/download')
    @ApiOperation({ summary: 'Obter URL de download de um documento' })
    async getDownloadUrl(
    @CurrentUser('id')
    userId: string, 
    @Param('id')
    id: string) {
        const doc = await this.prisma.document.findUnique({
            where: { id },
            select: { consultationId: true },
        });
        if (!doc) {
            throw new NotFoundException('Documento não encontrado');
        }
        await this.consultationService.findOne(userId, doc.consultationId);
        const url = await this.documentService.getDownloadUrl(id);
        return { url };
    }
    @Post('consultation/:consultationId/generate')
    @ApiOperation({ summary: 'Gerar documento em Markdown a partir de um template (IA)' })
    async generateMarkdownDocument(
    @CurrentUser('id')
    userId: string, 
    @Param('consultationId')
    consultationId: string, 
    @Body()
    dto: GenerateMarkdownDocumentDto) {
        const consultation = await this.consultationService.findOne(userId, consultationId);
        const template = await this.prisma.documentTemplate.findFirst({
            where: {
                id: dto.templateId,
                userId,
                isActive: true,
            },
        });
        if (!template) {
            throw new NotFoundException('Template não encontrado');
        }
        if (isNoAiTemplate(template.key)) {
            const structuredData = {
                type: 'ATTENDANCE_DECLARATION' as const,
                data: buildAttendanceDeclarationData(consultation),
            };
            const type = mapTemplateKeyToDocumentType(template.key);
            const existingDocument = await this.prisma.document.findFirst({
                where: { consultationId, templateId: template.id },
                select: { id: true },
            });
            let document: {
                id: string;
            };
            const docPayload = {
                title: template.name,
                content: { templateId: template.id, templateKey: template.key } as any,
                markdown: '',
                structuredData: structuredData as any,
            };
            if (existingDocument) {
                document = await this.prisma.fencedWrite(userId, (tx) => tx.document.update({
                    where: { id: existingDocument.id },
                    data: { ...docPayload, updatedAt: new Date() },
                    select: { id: true },
                }));
            }
            else {
                document = await this.prisma.fencedWrite(userId, (tx) => tx.document.create({
                    data: { consultationId, type, templateId: template.id, ...docPayload },
                    select: { id: true },
                }));
            }
            await this.incrementTemplateUsage.execute({ templateId: template.id, userId }).catch(() => { });
            return { documentId: document.id };
        }
        if (!consultation.transcriptionText) {
            throw new BadRequestException('Consulta não possui transcrição. Faça a transcrição primeiro.');
        }
        const aiCtx = {
            userId,
            consultationId,
            meta: { templateId: template.id, templateName: template.name },
        };
        const structuredType = mapTemplateKeyToStructuredType(template.key);
        if (structuredType) {
            const ai = await this.agentsClient.generateStructuredDocument({
                consultationId,
                documentType: structuredType,
                transcription: consultation.transcriptionText,
                relevantInfo: consultation.relevantInfo || undefined,
            }, aiCtx);
            const enrichedData = enrichStructuredData(ai.structuredData, consultation);
            const type = mapTemplateKeyToDocumentType(template.key);
            const existingDocument = await this.prisma.document.findFirst({
                where: { consultationId, templateId: template.id },
                select: { id: true },
            });
            let document: {
                id: string;
            };
            if (existingDocument) {
                document = await this.prisma.fencedWrite(userId, (tx) => tx.document.update({
                    where: { id: existingDocument.id },
                    data: {
                        title: template.name,
                        content: {
                            templateId: template.id,
                            templateKey: template.key,
                            agent: ai.meta,
                        } as any,
                        structuredData: enrichedData as any,
                        updatedAt: new Date(),
                    },
                    select: { id: true },
                }));
            }
            else {
                document = await this.prisma.fencedWrite(userId, (tx) => tx.document.create({
                    data: {
                        consultationId,
                        type,
                        title: template.name,
                        content: {
                            templateId: template.id,
                            templateKey: template.key,
                            agent: ai.meta,
                        } as any,
                        structuredData: enrichedData as any,
                        templateId: template.id,
                    },
                    select: { id: true },
                }));
            }
            await this.incrementTemplateUsage.execute({ templateId: template.id, userId }).catch(() => { });
            return { documentId: document.id };
        }
        const ai = await this.agentsClient.generateMarkdownDocument({
            consultationId,
            templatePrompt: template.prompt,
            transcription: consultation.transcriptionText,
            relevantInfo: consultation.relevantInfo || undefined,
        }, aiCtx);
        const type = mapTemplateKeyToDocumentType(template.key);
        const existingDocument = await this.prisma.document.findFirst({
            where: {
                consultationId,
                templateId: template.id,
            },
            select: { id: true },
        });
        let document: {
            id: string;
        };
        if (existingDocument) {
            document = await this.prisma.fencedWrite(userId, (tx) => tx.document.update({
                where: { id: existingDocument.id },
                data: {
                    title: template.name,
                    content: {
                        templateId: template.id,
                        templateKey: template.key,
                        agent: ai.meta,
                    } as any,
                    markdown: ai.markdown,
                    updatedAt: new Date(),
                },
                select: { id: true },
            }));
        }
        else {
            document = await this.prisma.fencedWrite(userId, (tx) => tx.document.create({
                data: {
                    consultationId,
                    type,
                    title: template.name,
                    content: {
                        templateId: template.id,
                        templateKey: template.key,
                        agent: ai.meta,
                    } as any,
                    markdown: ai.markdown,
                    templateId: template.id,
                },
                select: { id: true },
            }));
        }
        await this.incrementTemplateUsage.execute({ templateId: template.id, userId }).catch(() => { });
        return { documentId: document.id };
    }
    @Post('consultation/:consultationId/generate-stream')
    @ApiOperation({ summary: 'Gerar documento em Markdown com streaming SSE' })
    async generateMarkdownDocumentStream(
    @CurrentUser('id')
    userId: string, 
    @Param('consultationId')
    consultationId: string, 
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
            const consultation = await this.consultationService.findOne(userId, consultationId);
            const template = await this.prisma.documentTemplate.findFirst({
                where: { id: dto.templateId, userId, isActive: true },
            });
            if (!template) {
                res.write(`data: ${JSON.stringify({ type: 'error', error: 'Template não encontrado' })}\n\n`);
                res.end();
                return;
            }
            const aiCtx = {
                userId,
                consultationId,
                meta: { templateId: template.id, templateName: template.name },
            };
            if (isNoAiTemplate(template.key)) {
                const structuredData = {
                    type: 'ATTENDANCE_DECLARATION' as const,
                    data: buildAttendanceDeclarationData(consultation),
                };
                const type = mapTemplateKeyToDocumentType(template.key);
                const existingDocument = await this.prisma.document.findFirst({
                    where: { consultationId, templateId: template.id },
                    select: { id: true },
                });
                let document: {
                    id: string;
                };
                const docPayload = {
                    title: template.name,
                    content: { templateId: template.id, templateKey: template.key } as any,
                    markdown: '',
                    structuredData: structuredData as any,
                };
                if (existingDocument) {
                    document = await this.prisma.fencedWrite(userId, (tx) => tx.document.update({
                        where: { id: existingDocument.id },
                        data: { ...docPayload, updatedAt: new Date() },
                        select: { id: true },
                    }));
                }
                else {
                    document = await this.prisma.fencedWrite(userId, (tx) => tx.document.create({
                        data: { consultationId, type, templateId: template.id, ...docPayload },
                        select: { id: true },
                    }));
                }
                await this.incrementTemplateUsage.execute({ templateId: template.id, userId }).catch(() => { });
                if (!closed) {
                    res.write(`data: ${JSON.stringify({ type: 'done', documentId: document.id })}\n\n`);
                    res.end();
                }
                return;
            }
            if (!consultation.transcriptionText) {
                res.write(`data: ${JSON.stringify({ type: 'error', error: 'Consulta não possui transcrição. Faça a transcrição primeiro.' })}\n\n`);
                res.end();
                return;
            }
            const structuredType = mapTemplateKeyToStructuredType(template.key);
            if (structuredType) {
                if (!closed) {
                    res.write(`data: ${JSON.stringify({ type: 'status', message: 'Gerando documento estruturado...' })}\n\n`);
                }
                const ai = await this.agentsClient.generateStructuredDocument({
                    consultationId,
                    documentType: structuredType,
                    transcription: consultation.transcriptionText,
                    relevantInfo: consultation.relevantInfo || undefined,
                }, aiCtx);
                const enrichedData = enrichStructuredData(ai.structuredData, consultation);
                const type = mapTemplateKeyToDocumentType(template.key);
                const existingDocument = await this.prisma.document.findFirst({
                    where: { consultationId, templateId: template.id },
                    select: { id: true },
                });
                let document: {
                    id: string;
                };
                if (existingDocument) {
                    document = await this.prisma.fencedWrite(userId, (tx) => tx.document.update({
                        where: { id: existingDocument.id },
                        data: {
                            title: template.name,
                            content: { templateId: template.id, templateKey: template.key, agent: ai.meta } as any,
                            structuredData: enrichedData as any,
                            updatedAt: new Date(),
                        },
                        select: { id: true },
                    }));
                }
                else {
                    document = await this.prisma.fencedWrite(userId, (tx) => tx.document.create({
                        data: {
                            consultationId,
                            type,
                            title: template.name,
                            content: { templateId: template.id, templateKey: template.key, agent: ai.meta } as any,
                            structuredData: enrichedData as any,
                            templateId: template.id,
                        },
                        select: { id: true },
                    }));
                }
                await this.incrementTemplateUsage.execute({ templateId: template.id, userId }).catch(() => { });
                if (!closed) {
                    res.write(`data: ${JSON.stringify({ type: 'done', documentId: document.id })}\n\n`);
                    res.end();
                }
                return;
            }
            const agentStream = this.agentsClient.generateMarkdownDocumentStream({
                consultationId,
                templatePrompt: template.prompt,
                transcription: consultation.transcriptionText,
                relevantInfo: consultation.relevantInfo || undefined,
            }, aiCtx);
            let finalMarkdown = '';
            let finalMeta: any = null;
            for await (const event of agentStream) {
                if (closed)
                    return;
                if (event.type === 'chunk') {
                    res.write(`data: ${JSON.stringify({ type: 'chunk', text: event.text })}\n\n`);
                }
                else if (event.type === 'done') {
                    finalMarkdown = event.markdown;
                    finalMeta = event.meta;
                }
                else if (event.type === 'error') {
                    res.write(`data: ${JSON.stringify({ type: 'error', error: event.error })}\n\n`);
                    res.end();
                    return;
                }
            }
            if (!finalMarkdown) {
                res.write(`data: ${JSON.stringify({ type: 'error', error: 'Documento vazio gerado' })}\n\n`);
                res.end();
                return;
            }
            const type = mapTemplateKeyToDocumentType(template.key);
            const existingDocument = await this.prisma.document.findFirst({
                where: { consultationId, templateId: template.id },
                select: { id: true },
            });
            let document: {
                id: string;
            };
            if (existingDocument) {
                document = await this.prisma.fencedWrite(userId, (tx) => tx.document.update({
                    where: { id: existingDocument.id },
                    data: {
                        title: template.name,
                        content: { templateId: template.id, templateKey: template.key, agent: finalMeta } as any,
                        markdown: finalMarkdown,
                        updatedAt: new Date(),
                    },
                    select: { id: true },
                }));
            }
            else {
                document = await this.prisma.fencedWrite(userId, (tx) => tx.document.create({
                    data: {
                        consultationId,
                        type,
                        title: template.name,
                        content: { templateId: template.id, templateKey: template.key, agent: finalMeta } as any,
                        markdown: finalMarkdown,
                        templateId: template.id,
                    },
                    select: { id: true },
                }));
            }
            await this.incrementTemplateUsage.execute({ templateId: template.id, userId }).catch(() => { });
            if (!closed) {
                res.write(`data: ${JSON.stringify({ type: 'done', documentId: document.id })}\n\n`);
                res.end();
            }
        }
        catch (error: any) {
            this.logger.error(`generate-stream failed for consultation=${consultationId} template=${dto.templateId}: ${error.message}`, error.stack);
            if (!closed) {
                const errorMessage = error.message || 'Erro ao gerar documento';
                res.write(`data: ${JSON.stringify({ type: 'error', error: errorMessage })}\n\n`);
                res.end();
            }
        }
    }
    @Post('consultation/:consultationId/blank')
    @ApiOperation({ summary: 'Criar documento em branco' })
    async createBlankDocument(
    @CurrentUser('id')
    userId: string, 
    @Param('consultationId')
    consultationId: string, 
    @Body()
    dto: CreateBlankDocumentDto) {
        await this.consultationService.findOne(userId, consultationId);
        const document = await this.prisma.fencedWrite<{
            id: string;
        }>(userId, (tx) => tx.document.create({
            data: {
                consultationId,
                type: (dto.type as any) ?? 'REPORT',
                title: dto.title,
                content: { blank: true } as any,
                markdown: '',
            },
            select: { id: true },
        }));
        return { documentId: document.id };
    }
    @Patch(':id/markdown')
    @ApiOperation({ summary: 'Atualizar conteúdo Markdown de um documento' })
    async updateMarkdown(
    @CurrentUser('id')
    userId: string, 
    @Param('id')
    id: string, 
    @Body()
    dto: UpdateMarkdownDocumentDto) {
        const doc = await this.prisma.document.findUnique({
            where: { id },
            select: { id: true, consultationId: true },
        });
        if (!doc) {
            throw new NotFoundException('Documento não encontrado');
        }
        await this.consultationService.findOne(userId, doc.consultationId);
        const updated = await this.prisma.fencedWrite(userId, (tx) => tx.document.update({
            where: { id },
            data: { markdown: dto.markdown },
            select: { id: true, markdown: true, updatedAt: true },
        }));
        return updated;
    }
    @Patch(':id/structured-data')
    @ApiOperation({ summary: 'Atualizar dados estruturados de um documento' })
    async updateStructuredData(
    @CurrentUser('id')
    userId: string, 
    @Param('id')
    id: string, 
    @Body()
    dto: UpdateStructuredDataDto) {
        const doc = await this.prisma.document.findUnique({
            where: { id },
            select: { id: true, consultationId: true },
        });
        if (!doc) {
            throw new NotFoundException('Documento não encontrado');
        }
        await this.consultationService.findOne(userId, doc.consultationId);
        const updated = await this.prisma.fencedWrite(userId, (tx) => tx.document.update({
            where: { id },
            data: { structuredData: dto.structuredData as any },
            select: { id: true, structuredData: true, updatedAt: true },
        }));
        return updated;
    }
    @Post(':id/improve')
    @ApiOperation({ summary: 'Melhorar documento Markdown com IA' })
    async improveMarkdown(
    @CurrentUser('id')
    userId: string, 
    @Param('id')
    id: string, 
    @Body()
    dto: ImproveMarkdownDocumentDto) {
        const doc = await this.prisma.document.findUnique({
            where: { id },
            select: {
                id: true,
                consultationId: true,
                markdown: true,
            },
        });
        if (!doc) {
            throw new NotFoundException('Documento não encontrado');
        }
        await this.consultationService.findOne(userId, doc.consultationId);
        if (!String(doc.markdown || '').trim()) {
            throw new BadRequestException('Documento não possui conteúdo para melhorar');
        }
        const ai = await this.agentsClient.improveMarkdownDocument({
            consultationId: doc.consultationId,
            markdown: doc.markdown as string,
            instructions: dto.instructions,
        }, { userId, consultationId: doc.consultationId });
        const updated = await this.prisma.fencedWrite(userId, (tx) => tx.document.update({
            where: { id },
            data: { markdown: ai.markdown },
            select: { id: true, markdown: true, updatedAt: true },
        }));
        return updated;
    }
    @Patch(':id/mark-read')
    @ApiOperation({ summary: 'Marcar documento como lido' })
    async markAsRead(
    @CurrentUser('id')
    userId: string, 
    @Param('id')
    id: string) {
        const doc = await this.prisma.document.findUnique({
            where: { id },
            select: { id: true, consultationId: true, readAt: true },
        });
        if (!doc) {
            throw new NotFoundException('Documento não encontrado');
        }
        await this.consultationService.findOne(userId, doc.consultationId);
        if (!doc.readAt) {
            await this.prisma.fencedWrite(userId, (tx) => tx.document.update({
                where: { id },
                data: { readAt: new Date() },
            }));
        }
        return { success: true };
    }
    @Delete(':id')
    @ApiOperation({ summary: 'Deletar um documento (apenas antes da consulta ser concluída)' })
    async deleteDocument(
    @CurrentUser('id')
    userId: string, 
    @Param('id')
    id: string) {
        const doc = await this.prisma.document.findUnique({
            where: { id },
            select: {
                id: true,
                consultationId: true,
                consultation: { select: { completedAt: true } },
            },
        });
        if (!doc) {
            throw new NotFoundException('Documento não encontrado');
        }
        await this.consultationService.findOne(userId, doc.consultationId);
        if (doc.consultation?.completedAt) {
            throw new BadRequestException('Não é possível deletar documentos após a consulta ser concluída');
        }
        return this.documentService.deleteDocument(id);
    }
}
function mapTemplateKeyToDocumentType(key: string): any {
    const normalized = String(key || '').toUpperCase();
    if (normalized === 'PRESCRICAO' || normalized === 'PRESCRICAO_RECEITA')
        return 'PRESCRIPTION';
    if (normalized === 'ATESTADO')
        return 'CERTIFICATE';
    if (normalized === 'PEDIDO_EXAMES')
        return 'EXAM_REQUEST';
    if (normalized === 'ENCAMINHAMENTO_MEDICO' || normalized === 'ENCAMINHAMENTO')
        return 'REFERRAL';
    if (normalized === 'DECLARACAO_COMPARECIMENTO')
        return 'ATTENDANCE_DECLARATION';
    if (normalized === 'RECOMENDACOES')
        return 'RECOMMENDATIONS';
    return 'REPORT';
}
function mapTemplateKeyToStructuredType(key: string): 'PRESCRIPTION' | 'EXAM_REQUEST' | 'CERTIFICATE' | 'REFERRAL' | 'ATTENDANCE_DECLARATION' | null {
    const normalized = String(key || '').toUpperCase();
    if (normalized === 'PRESCRICAO' || normalized === 'PRESCRICAO_RECEITA')
        return 'PRESCRIPTION';
    if (normalized === 'PEDIDO_EXAMES')
        return 'EXAM_REQUEST';
    if (normalized === 'ATESTADO')
        return 'CERTIFICATE';
    if (normalized === 'ENCAMINHAMENTO' || normalized === 'ENCAMINHAMENTO_MEDICO')
        return 'REFERRAL';
    if (normalized === 'DECLARACAO_COMPARECIMENTO')
        return 'ATTENDANCE_DECLARATION';
    return null;
}
function enrichStructuredData(structuredData: any, consultation: {
    startedAt?: Date | null;
    createdAt: Date;
}): any {
    if (structuredData?.type === 'CERTIFICATE' && structuredData.data) {
        const refDate = consultation.startedAt ?? consultation.createdAt;
        structuredData.data.consultationDate = dateFmtBR.format(refDate);
    }
    return structuredData;
}
function isNoAiTemplate(key: string): boolean {
    return String(key || '').toUpperCase() === 'DECLARACAO_COMPARECIMENTO';
}
const dateFmtBR = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' });
function formatTimeBR(date: Date): string {
    return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
}
function buildAttendanceDeclarationData(consultation: {
    startedAt?: Date | null;
    completedAt?: Date | null;
    createdAt: Date;
}) {
    const refDate = consultation.startedAt ?? consultation.createdAt;
    const consultationDate = dateFmtBR.format(refDate);
    const entryTime = formatTimeBR(consultation.startedAt ?? consultation.createdAt);
    const exitTime = formatTimeBR(new Date());
    return { consultationDate, entryTime, exitTime };
}
