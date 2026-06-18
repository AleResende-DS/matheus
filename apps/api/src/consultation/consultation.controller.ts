import { Controller, Get, Patch, Post, Put, Delete, Body, Param, Query, UploadedFile, UploadedFiles, UseInterceptors, BadRequestException, Req, Res, } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { Request, Response } from 'express';
import { ConsultationService } from './consultation.service';
import { ConsultationEventsService } from './consultation-events.service';
import { SaveTranscriptionDto } from './dto/save-transcription.dto';
import { ListConsultationsDto } from './dto/list-consultations.dto';
import { CreateConsultationDto } from './dto/create-consultation.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { NoTransform } from '../common/decorators/no-transform.decorator';
@ApiTags('consultations')
@ApiBearerAuth()
@Controller('consultations')
export class ConsultationController {
    constructor(private readonly consultationService: ConsultationService, private readonly eventsService: ConsultationEventsService) { }
    @Post()
    @ApiOperation({ summary: 'Criar nova consulta' })
    create(
    @CurrentUser('id')
    userId: string, 
    @Body()
    dto: CreateConsultationDto) {
        return this.consultationService.create(userId, dto);
    }
    @Put(':id/patient')
    @ApiOperation({ summary: 'Vincular/desvincular paciente da consulta' })
    updatePatient(
    @CurrentUser('id')
    userId: string, 
    @Param('id')
    id: string, 
    @Body('patientId')
    patientId: string | null) {
        return this.consultationService.updatePatient(userId, id, patientId);
    }
    @Get()
    @ApiOperation({ summary: 'Listar consultas com filtros e paginação' })
    findAll(
    @CurrentUser('id')
    userId: string, 
    @Query()
    query: ListConsultationsDto) {
        return this.consultationService.findAll(userId, query);
    }
    @Get('stats')
    @ApiOperation({ summary: 'Estatísticas agregadas de consultas (dashboard)' })
    getStats(
    @CurrentUser('id')
    userId: string, 
    @Query('start')
    start?: string, 
    @Query('end')
    end?: string, 
    @Query('today')
    today?: string) {
        return this.consultationService.getStats(userId, { start, end, today });
    }
    @Get('recent')
    @ApiOperation({ summary: 'Listar consultas recentes' })
    getRecent(
    @CurrentUser('id')
    userId: string, 
    @Query('limit')
    limit?: number) {
        return this.consultationService.getRecent(userId, limit);
    }
    @Get(':id/events')
    @NoTransform()
    @ApiOperation({ summary: 'SSE stream de atualizações em tempo real da consulta' })
    async streamEvents(
    @CurrentUser('id')
    userId: string, 
    @Param('id')
    id: string, 
    @Req()
    req: Request, 
    @Res()
    res: Response) {
        await this.consultationService.findOne(userId, id);
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.setHeader('X-Accel-Buffering', 'no');
        res.flushHeaders();
        res.write(`data: ${JSON.stringify({ type: 'connected' })}\n\n`);
        const cleanup = this.eventsService.register(id, res);
        const pingInterval = setInterval(() => {
            try {
                res.write(`data: ${JSON.stringify({ type: 'ping' })}\n\n`);
            }
            catch {
                clearInterval(pingInterval);
            }
        }, 30000);
        req.on('close', () => {
            clearInterval(pingInterval);
            cleanup();
        });
    }
    @Get(':id')
    @ApiOperation({ summary: 'Obter detalhes de uma consulta' })
    findOne(
    @CurrentUser('id')
    userId: string, 
    @Param('id')
    id: string) {
        return this.consultationService.findOne(userId, id);
    }
    @Patch(':id/transcription')
    @ApiOperation({ summary: 'Atualizar transcrição da consulta' })
    updateTranscription(
    @CurrentUser('id')
    userId: string, 
    @Param('id')
    id: string, 
    @Body('text')
    text: string) {
        return this.consultationService.updateTranscription(userId, id, text);
    }
    @Post(':id/save-transcription')
    @ApiOperation({ summary: 'Salvar transcrição da consulta' })
    saveTranscription(
    @CurrentUser('id')
    userId: string, 
    @Param('id')
    id: string, 
    @Body()
    dto: SaveTranscriptionDto) {
        return this.consultationService.saveTranscription(userId, id, dto.transcription);
    }
    @Post(':id/complete')
    @ApiOperation({ summary: 'Finalizar consulta' })
    complete(
    @CurrentUser('id')
    userId: string, 
    @Param('id')
    id: string) {
        return this.consultationService.complete(userId, id);
    }
    @Post(':id/favorite/toggle')
    @ApiOperation({ summary: 'Favoritar/desfavoritar consulta' })
    toggleFavorite(
    @CurrentUser('id')
    userId: string, 
    @Param('id')
    id: string) {
        return this.consultationService.toggleFavorite(userId, id);
    }
    @Post(':id/security-ignore/toggle')
    @ApiOperation({ summary: 'Ignorar/restaurar consulta no cálculo de segurança jurídica' })
    toggleSecurityIgnore(
    @CurrentUser('id')
    userId: string, 
    @Param('id')
    id: string) {
        return this.consultationService.toggleSecurityIgnore(userId, id);
    }
    @Post(':id/process-relevant-file')
    @UseInterceptors(FileInterceptor('file', {
        limits: { fileSize: 50 * 1024 * 1024 },
    }))
    @ApiOperation({ summary: 'Processar arquivo relevante com IA' })
    async processRelevantFile(
    @CurrentUser('id')
    userId: string, 
    @Param('id')
    id: string, 
    @UploadedFile()
    file: Express.Multer.File) {
        if (!file) {
            throw new BadRequestException('Nenhum arquivo foi enviado.');
        }
        return this.consultationService.processRelevantFile(userId, id, file);
    }
    @Post(':id/process-relevant-files')
    @UseInterceptors(FilesInterceptor('files', 10, {
        limits: { fileSize: 50 * 1024 * 1024 },
    }))
    @ApiOperation({
        summary: 'Processar múltiplos arquivos relevantes com IA (batch)',
        description: 'Usado principalmente pelo app iOS ao escanear múltiplas páginas com VisionKit. Processa arquivos sequencialmente; falhas individuais não abortam o lote.',
    })
    async processRelevantFiles(
    @CurrentUser('id')
    userId: string, 
    @Param('id')
    id: string, 
    @UploadedFiles()
    files: Express.Multer.File[]) {
        return this.consultationService.processRelevantFiles(userId, id, files ?? []);
    }
    @Patch(':id/title')
    @ApiOperation({ summary: 'Atualizar título da consulta' })
    updateTitle(
    @CurrentUser('id')
    userId: string, 
    @Param('id')
    id: string, 
    @Body('title')
    title: string) {
        return this.consultationService.updateTitle(userId, id, title ?? '');
    }
    @Patch(':id/relevant-info')
    @ApiOperation({ summary: 'Atualizar informações relevantes da consulta' })
    updateRelevantInfo(
    @CurrentUser('id')
    userId: string, 
    @Param('id')
    id: string, 
    @Body('relevantInfo')
    relevantInfo: string) {
        return this.consultationService.updateRelevantInfo(userId, id, relevantInfo);
    }
    @Get(':id/relevant-files/:fileId/url')
    @ApiOperation({ summary: 'Obter URL assinada para download de arquivo relevante' })
    getRelevantFileUrl(
    @CurrentUser('id')
    userId: string, 
    @Param('id')
    id: string, 
    @Param('fileId')
    fileId: string) {
        return this.consultationService.getRelevantFileUrl(userId, id, fileId);
    }
    @Delete(':id/relevant-files/:fileId')
    @ApiOperation({ summary: 'Deletar arquivo relevante' })
    deleteRelevantFile(
    @CurrentUser('id')
    userId: string, 
    @Param('id')
    id: string, 
    @Param('fileId')
    fileId: string) {
        return this.consultationService.deleteRelevantFile(userId, id, fileId);
    }
    @Post(':id/analyze-alerts')
    @ApiOperation({ summary: 'Analisar documentos e gerar alertas clínicos' })
    analyzeAlerts(
    @CurrentUser('id')
    userId: string, 
    @Param('id')
    id: string) {
        return this.consultationService.analyzeDocumentAlerts(userId, id);
    }
    @Patch(':id/dismiss-alert')
    @ApiOperation({ summary: 'Dispensar um alerta clínico' })
    dismissAlert(
    @CurrentUser('id')
    userId: string, 
    @Param('id')
    id: string, 
    @Body('documentId')
    documentId: string, 
    @Body('alertId')
    alertId: string) {
        return this.consultationService.dismissAlert(userId, id, documentId, alertId);
    }
}
