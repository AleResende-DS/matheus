import { Controller, Post, Body, Param, Inject, forwardRef, Res, Req, Logger, BadRequestException, BadGatewayException, UnauthorizedException, UseInterceptors, UploadedFile, ParseFilePipe, MaxFileSizeValidator, FileTypeValidator, } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { FileInterceptor } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { Response, Request } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { ConsultationService } from '../consultation/consultation.service';
import { RedisService } from '../redis/redis.service';
import { CurrentUserId } from '../common/decorators/current-user.decorator';
import { TranscribeAudioDto } from './dto/transcribe-audio.dto';
import { GenerateTemplateDto } from './dto/generate-template.dto';
import { FormatTemplateDto } from './dto/format-template.dto';
import { RefineTemplateDto } from './dto/refine-template.dto';
import { RequestUploadUrlDto, RequestUploadUrlResponseDto, TranscribeWithFileDto, } from './dto/transcribe-with-file.dto';
import { AgentsClient } from './agents.client';
type AuthenticatedRequest = Request;
@ApiTags('ai')
@ApiBearerAuth()
@Controller('ai')
export class AiController {
    private readonly logger = new Logger(AiController.name);
    constructor(private readonly agentsClient: AgentsClient, 
    @Inject(forwardRef(() => ConsultationService))
    private readonly consultationService: ConsultationService, private readonly config: ConfigService, private readonly redisService: RedisService) { }
    @Post('transcribe-audio')
    @Throttle({ ai: { limit: 20, ttl: 60000 } })
    @ApiOperation({ summary: 'Transcrever áudio completo com Gemini (streaming)' })
    async transcribeAudio(
    @Body()
    dto: TranscribeAudioDto, 
    @CurrentUserId()
    userId: string, 
    @Req()
    req: AuthenticatedRequest, 
    @Res()
    res: Response) {
        this.logger.log(`Received transcription request for consultation ${dto.consultationId}`);
        const autoSave = dto.autoSave !== false;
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
            const response = await this.agentsClient.transcribeAudio({ audioBase64: dto.audioBase64, mimeType: dto.mimeType }, {
                userId,
                consultationId: dto.consultationId ?? undefined,
                audioSeconds: dto.audioSeconds,
            });
            const fullText = response.transcription || '';
            const speechDetected = response.speechDetected ?? true;
            const chunkSize = fullText.length > 12000 ? 420 : 220;
            for (const part of chunkText(fullText, chunkSize)) {
                if (closed)
                    return;
                res.write(`data: ${JSON.stringify({ type: 'chunk', text: part, speechDetected })}\n\n`);
                await sleep(25);
            }
            if (closed)
                return;
            res.write(`data: ${JSON.stringify({ type: 'complete', fullText, speechDetected })}\n\n`);
            if (dto.consultationId) {
                const deltaSecondsRaw = dto.audioSeconds;
                if (typeof deltaSecondsRaw === 'number' && Number.isFinite(deltaSecondsRaw) && deltaSecondsRaw > 0) {
                    const deltaSeconds = Math.max(1, Math.round(deltaSecondsRaw));
                    try {
                        await this.consultationService.incrementAudioSecondsTotal(userId, dto.consultationId, deltaSeconds);
                    }
                    catch (incErr: any) {
                        this.logger.warn(`Failed to increment audioSecondsTotal for consultation ${dto.consultationId}: ${String(incErr?.message || incErr)}`);
                    }
                }
            }
            if (dto.consultationId && fullText && autoSave && speechDetected) {
                try {
                    this.logger.log(`Saving transcription to database for consultation ${dto.consultationId}...`);
                    await this.consultationService.updateTranscription(userId, dto.consultationId, fullText);
                    this.logger.log(`Transcription saved successfully to database`);
                    res.write(`data: ${JSON.stringify({
                        type: 'saved',
                        message: 'Transcrição salva no banco de dados',
                        fullText,
                        speechDetected,
                    })}\n\n`);
                    try {
                        if (await this.consultationService.hasDefaultTitle(userId, dto.consultationId!)) {
                            const titleRes = await this.agentsClient.generateConsultationTitle({ transcription: fullText }, { userId, consultationId: dto.consultationId });
                            if (titleRes.title && !closed) {
                                await this.consultationService.updateTitleIfDefault(userId, dto.consultationId!, titleRes.title);
                                res.write(`data: ${JSON.stringify({ type: 'title', title: titleRes.title })}\n\n`);
                            }
                        }
                    }
                    catch (titleErr: any) {
                        this.logger.warn(`Title generation failed for ${dto.consultationId}: ${titleErr?.message}`);
                    }
                }
                catch (saveError: any) {
                    this.logger.error(`Failed to save transcription: ${saveError.message}`);
                    res.write(`data: ${JSON.stringify({
                        type: 'warning',
                        message: 'Transcrição completa, mas falhou ao salvar no banco',
                        fullText,
                        speechDetected,
                    })}\n\n`);
                }
            }
            else {
                res.write(`data: ${JSON.stringify({ type: 'done', fullText, speechDetected })}\n\n`);
            }
            res.end();
        }
        catch (error: any) {
            if (closed)
                return;
            this.logger.error(`Transcription endpoint error: ${error.message}`);
            res.write(`data: ${JSON.stringify({
                type: 'error',
                error: 'Falha na transcrição',
            })}\n\n`);
            res.end();
        }
    }
    @Post('transcribe-audio-sync')
    @Throttle({ ai: { limit: 20, ttl: 60000 } })
    @ApiOperation({ summary: 'Transcrever áudio completo com Gemini (síncrono)' })
    async transcribeAudioSync(
    @Body()
    dto: TranscribeAudioDto, 
    @CurrentUserId()
    userId: string) {
        const { speechDetected, transcription } = await this.agentsClient.transcribeAudio({ audioBase64: dto.audioBase64, mimeType: dto.mimeType }, {
            userId,
            consultationId: dto.consultationId ?? undefined,
            audioSeconds: dto.audioSeconds,
        });
        if (dto.consultationId) {
            const deltaSecondsRaw = dto.audioSeconds;
            if (typeof deltaSecondsRaw === 'number' && Number.isFinite(deltaSecondsRaw) && deltaSecondsRaw > 0) {
                const deltaSeconds = Math.max(1, Math.round(deltaSecondsRaw));
                try {
                    await this.consultationService.incrementAudioSecondsTotal(userId, dto.consultationId, deltaSeconds);
                }
                catch (incErr: any) {
                    this.logger.warn(`Failed to increment audioSecondsTotal for consultation ${dto.consultationId}: ${String(incErr?.message || incErr)}`);
                }
            }
            if (speechDetected && transcription.trim()) {
                await this.consultationService.saveTranscription(userId, dto.consultationId, transcription);
            }
        }
        return {
            transcription,
            speechDetected,
        };
    }
    @Post('generate-template')
    @ApiOperation({ summary: 'Gerar template de documento com IA' })
    async generateTemplate(
    @Body()
    dto: GenerateTemplateDto, 
    @CurrentUserId()
    userId: string) {
        const response = await this.agentsClient.generateTemplate({ description: dto.description }, { userId });
        return {
            name: response.name,
            prompt: response.prompt,
            meta: response.meta,
        };
    }
    @Post('format-template')
    @ApiOperation({ summary: 'Formatar template de documento com IA' })
    async formatTemplate(
    @Body()
    dto: FormatTemplateDto, 
    @CurrentUserId()
    userId: string) {
        const response = await this.agentsClient.formatTemplate({ content: dto.content }, { userId });
        return {
            content: response.content,
            meta: response.meta,
        };
    }
    @Post('refine-template')
    @ApiOperation({ summary: 'Refinar template de documento com IA' })
    async refineTemplate(
    @Body()
    dto: RefineTemplateDto, 
    @CurrentUserId()
    userId: string) {
        const response = await this.agentsClient.refineTemplate({ currentName: dto.currentName, currentPrompt: dto.currentPrompt, instruction: dto.instruction }, { userId });
        return {
            name: response.name,
            prompt: response.prompt,
            meta: response.meta,
        };
    }
    @Post('upload-audio')
    @Throttle({ ai: { limit: 20, ttl: 60000 } })
    @UseInterceptors(FileInterceptor('audio'))
    @ApiConsumes('multipart/form-data')
    @ApiOperation({ summary: 'Upload de áudio para Google Files API (proxy)' })
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                audio: { type: 'string', format: 'binary' },
            },
        },
    })
    async uploadAudio(
    @UploadedFile(new ParseFilePipe({
        validators: [
            new MaxFileSizeValidator({ maxSize: 100 * 1024 * 1024 }),
        ],
    }))
    file: Express.Multer.File, 
    @CurrentUserId()
    userId: string) {
        const apiKey = this.config.get<string>('GOOGLE_API_KEY');
        if (!apiKey) {
            throw new BadGatewayException('GOOGLE_API_KEY não configurada');
        }
        const mimeType = file.mimetype || 'audio/webm';
        const baseMimeType = mimeType.split(';')[0].trim();
        const allowedMimeTypes = ['audio/webm', 'audio/mp4', 'audio/mpeg', 'audio/ogg', 'audio/wav'];
        if (!allowedMimeTypes.includes(baseMimeType)) {
            throw new BadRequestException(`Tipo de arquivo não suportado: ${mimeType}`);
        }
        this.logger.log(`Uploading audio to Google Files API: ${file.size} bytes, type: ${mimeType}`);
        try {
            const initResponse = await fetch(`https://generativelanguage.googleapis.com/upload/v1beta/files?uploadType=resumable&key=${apiKey}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Goog-Upload-Protocol': 'resumable',
                    'X-Goog-Upload-Command': 'start',
                    'X-Goog-Upload-Header-Content-Length': String(file.size),
                    'X-Goog-Upload-Header-Content-Type': mimeType,
                },
                body: JSON.stringify({
                    file: {
                        displayName: `audio-${userId}-${Date.now()}`,
                        mimeType: mimeType,
                    },
                }),
            });
            if (!initResponse.ok) {
                const error = await initResponse.text();
                this.logger.error(`Failed to init upload: ${error}`);
                throw new BadGatewayException('Falha ao iniciar upload');
            }
            const uploadUrl = initResponse.headers.get('x-goog-upload-url');
            if (!uploadUrl) {
                throw new BadGatewayException('URL de upload não retornada pelo Google');
            }
            const uploadResponse = await fetch(uploadUrl, {
                method: 'PUT',
                headers: {
                    'Content-Length': String(file.size),
                    'X-Goog-Upload-Offset': '0',
                    'X-Goog-Upload-Command': 'upload, finalize',
                },
                body: new Uint8Array(file.buffer),
            });
            if (!uploadResponse.ok) {
                const error = await uploadResponse.text();
                this.logger.error(`Failed to upload file: ${error}`);
                throw new BadGatewayException('Falha no upload do arquivo');
            }
            const result = await uploadResponse.json();
            const { uri: fileUri, name: fileName, state } = result.file;
            this.logger.log(`File uploaded successfully: ${fileName}, state: ${state}`);
            const uploadId = uuidv4();
            const redis = this.redisService.getClient();
            if (redis) {
                await redis.set(`upload:${uploadId}`, JSON.stringify({
                    userId,
                    mimeType,
                    fileSize: file.size,
                    fileUri,
                    fileName,
                    createdAt: Date.now(),
                }), 'EX', 600);
            }
            return {
                uploadId,
                fileUri,
                fileName,
                mimeType,
            };
        }
        catch (error: any) {
            this.logger.error(`Upload error: ${error.message}`);
            throw new BadGatewayException('Falha no upload do arquivo de áudio');
        }
    }
    @Post('transcribe-with-file')
    @Throttle({ ai: { limit: 20, ttl: 60000 } })
    @ApiOperation({ summary: 'Transcrever áudio usando fileUri do Google Files' })
    async transcribeWithFile(
    @Body()
    dto: TranscribeWithFileDto, 
    @CurrentUserId()
    userId: string, 
    @Req()
    req: AuthenticatedRequest, 
    @Res()
    res: Response) {
        const redis = this.redisService.getClient();
        let parsedUploadData: {
            userId: string;
            mimeType: string;
            fileSize: number;
            fileUri?: string;
            fileName?: string;
        } | null = null;
        if (redis && dto.uploadId) {
            const uploadData = await redis.get(`upload:${dto.uploadId}`);
            if (uploadData) {
                try {
                    parsedUploadData = JSON.parse(uploadData);
                }
                catch {
                    this.logger.warn(`Corrupted upload data in Redis for ${dto.uploadId}`);
                }
                if (parsedUploadData && parsedUploadData.userId !== userId) {
                    throw new UnauthorizedException('Upload não pertence a este usuário');
                }
                await redis.del(`upload:${dto.uploadId}`);
            }
            else {
                this.logger.warn(`Upload ${dto.uploadId} not found in Redis, proceeding without validation`);
            }
        }
        const mimeType = parsedUploadData?.mimeType || 'audio/webm';
        this.logger.log(`Transcribing file ${dto.fileName} for user ${userId}`);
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
            const response = await this.agentsClient.transcribeWithFileUri({ fileUri: dto.fileUri, fileName: dto.fileName, mimeType }, {
                userId,
                consultationId: dto.consultationId ?? undefined,
                audioSeconds: dto.audioSeconds,
                meta: { uploadDirect: true },
            });
            const fullText = response.transcription || '';
            const speechDetected = response.speechDetected ?? true;
            const chunkSize = fullText.length > 12000 ? 420 : 220;
            for (const part of chunkText(fullText, chunkSize)) {
                if (closed)
                    return;
                res.write(`data: ${JSON.stringify({ type: 'chunk', text: part, speechDetected })}\n\n`);
                await sleep(25);
            }
            if (closed)
                return;
            res.write(`data: ${JSON.stringify({ type: 'complete', fullText, speechDetected })}\n\n`);
            if (dto.consultationId) {
                const deltaSecondsRaw = dto.audioSeconds;
                if (typeof deltaSecondsRaw === 'number' && Number.isFinite(deltaSecondsRaw) && deltaSecondsRaw > 0) {
                    const deltaSeconds = Math.max(1, Math.round(deltaSecondsRaw));
                    try {
                        await this.consultationService.incrementAudioSecondsTotal(userId, dto.consultationId, deltaSeconds);
                    }
                    catch (incErr: any) {
                        this.logger.warn(`Failed to increment audioSecondsTotal for consultation ${dto.consultationId}: ${String(incErr?.message || incErr)}`);
                    }
                }
            }
            if (dto.consultationId && fullText && speechDetected) {
                try {
                    await this.consultationService.updateTranscription(userId, dto.consultationId, fullText);
                    res.write(`data: ${JSON.stringify({
                        type: 'saved',
                        message: 'Transcrição salva no banco de dados',
                        fullText,
                        speechDetected,
                    })}\n\n`);
                    try {
                        if (await this.consultationService.hasDefaultTitle(userId, dto.consultationId!)) {
                            const titleRes = await this.agentsClient.generateConsultationTitle({ transcription: fullText }, { userId, consultationId: dto.consultationId });
                            if (titleRes.title && !closed) {
                                await this.consultationService.updateTitleIfDefault(userId, dto.consultationId!, titleRes.title);
                                res.write(`data: ${JSON.stringify({ type: 'title', title: titleRes.title })}\n\n`);
                            }
                        }
                    }
                    catch (titleErr: any) {
                        this.logger.warn(`Title generation failed for ${dto.consultationId}: ${titleErr?.message}`);
                    }
                }
                catch (saveError: any) {
                    res.write(`data: ${JSON.stringify({
                        type: 'warning',
                        message: 'Transcrição completa, mas falhou ao salvar',
                        fullText,
                        speechDetected,
                    })}\n\n`);
                }
            }
            else {
                res.write(`data: ${JSON.stringify({ type: 'done', fullText, speechDetected })}\n\n`);
            }
            res.end();
        }
        catch (error: any) {
            if (closed)
                return;
            this.logger.error(`Transcription error: ${error.message}`);
            res.write(`data: ${JSON.stringify({ type: 'error', error: 'Falha na transcrição' })}\n\n`);
            res.end();
        }
    }
}
function chunkText(text: string, maxChunkSize: number): string[] {
    const value = String(text || '');
    if (!value)
        return [];
    const max = Math.max(80, Number(maxChunkSize || 0) || 200);
    const chunks: string[] = [];
    let i = 0;
    while (i < value.length) {
        let end = Math.min(i + max, value.length);
        const lastNewline = value.lastIndexOf('\n', end);
        if (lastNewline > i + Math.floor(max * 0.6)) {
            end = lastNewline + 1;
        }
        chunks.push(value.slice(i, end));
        i = end;
    }
    return chunks;
}
function sleep(ms: number): Promise<void> {
    const delay = Math.max(0, Number(ms || 0) || 0);
    return new Promise((resolve) => setTimeout(resolve, delay));
}
