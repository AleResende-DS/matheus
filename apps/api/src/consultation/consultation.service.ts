import { Injectable, NotFoundException, BadRequestException, Logger, HttpException, BadGatewayException, } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AgentsClient } from '../ai/agents.client';
import { ListConsultationsDto } from './dto/list-consultations.dto';
import { StorageService } from '../storage/storage.service';
import { ProcessRelevantFileResponseDto, ProcessRelevantFileBatchItemDto, } from './dto/process-relevant-file.dto';
import { CreateConsultationDto } from './dto/create-consultation.dto';
import { ConsultationEventsService } from './consultation-events.service';
import { TrialService } from '../billing/services/trial.service';
import { PatientService } from '../patient/patient.service';
import { v4 as uuidv4 } from 'uuid';
import { NotificationEventsService } from '../notification/notification-events.service';
@Injectable()
export class ConsultationService {
    private readonly logger = new Logger(ConsultationService.name);
    constructor(private prisma: PrismaService, private readonly agentsClient: AgentsClient, private readonly storage: StorageService, private readonly config: ConfigService, private readonly eventsService: ConsultationEventsService, private readonly trialService: TrialService, private readonly patientService: PatientService, private readonly notificationEventsService: NotificationEventsService) { }
    async create(userId: string, dto: CreateConsultationDto) {
        const defaultTitle = `Consulta - ${new Date().toLocaleDateString('pt-BR')}`;
        const consultation = await this.prisma.$transaction(async (tx) => {
            await this.prisma.assertUserWritable(tx, userId);
            return tx.consultation.create({
                data: {
                    doctorId: userId,
                    title: defaultTitle,
                    patientId: dto.patientId || null,
                },
            });
        });
        await this.trialService.incrementConsultationCount(userId);
        this.notificationEventsService.emit(userId, {
            type: 'consultation_created',
            data: { id: consultation.id, title: consultation.title },
        });
        return consultation;
    }
    async updatePatient(userId: string, consultationId: string, patientId: string | null) {
        const consultation = await this.prisma.consultation.findFirst({
            where: { id: consultationId, doctorId: userId },
        });
        if (!consultation) {
            throw new NotFoundException('Consulta não encontrada.');
        }
        if (patientId) {
            const patient = await this.prisma.patient.findFirst({
                where: { id: patientId, userId },
            });
            if (!patient) {
                throw new NotFoundException('Paciente não encontrado.');
            }
        }
        return this.prisma.fencedWrite(userId, (tx) => tx.consultation.update({
            where: { id: consultationId },
            data: { patientId },
        }));
    }
    private isDefaultTitle(title: string | null): boolean {
        if (!title)
            return true;
        return /^Consulta - \d{2}\/\d{2}\/\d{4}$/.test(title);
    }
    async hasDefaultTitle(userId: string, consultationId: string): Promise<boolean> {
        const consultation = await this.prisma.consultation.findFirst({
            where: { id: consultationId, doctorId: userId },
            select: { title: true },
        });
        return !consultation || this.isDefaultTitle(consultation.title);
    }
    async updateTitleIfDefault(userId: string, consultationId: string, newTitle: string): Promise<void> {
        const consultation = await this.prisma.consultation.findFirst({
            where: { id: consultationId, doctorId: userId },
            select: { title: true },
        });
        if (!consultation || !this.isDefaultTitle(consultation.title))
            return;
        await this.prisma.$transaction(async (tx) => {
            await this.prisma.assertUserWritable(tx, userId);
            await tx.consultation.update({
                where: { id: consultationId },
                data: { title: newTitle.trim() },
            });
        });
    }
    async findAll(userId: string, query: ListConsultationsDto) {
        const page = query.page && query.page > 0 ? query.page : 1;
        const requestedPageSize = query.pageSize && query.pageSize > 0 ? query.pageSize : 25;
        const pageSize = Math.min(requestedPageSize, 100);
        const { take, skip } = this.prisma.paginate(page, pageSize);
        const baseWhere: Prisma.ConsultationWhereInput = {
            doctorId: userId,
        };
        if (!query.showCompleted && !query.noDocuments) {
            baseWhere.completedAt = null;
        }
        if (query.noDocuments) {
            baseWhere.documents = { none: {} };
            baseWhere.securityIgnored = false;
        }
        if (query.start || query.end) {
            const datetimeFilter: Prisma.DateTimeFilter = {};
            if (query.start) {
                datetimeFilter.gte = this.getUtcDateRange(query.start).startOfDay;
            }
            if (query.end) {
                datetimeFilter.lte = this.getUtcDateRange(query.end).endOfDay;
            }
            if (datetimeFilter.gte && datetimeFilter.lte && datetimeFilter.gte > datetimeFilter.lte) {
                throw new BadRequestException('Intervalo de datas inválido');
            }
            baseWhere.createdAt = datetimeFilter;
        }
        const include = {
            _count: { select: { documents: true } },
            favorites: {
                select: { id: true },
            },
        };
        if (query.order === 'newest' || query.order === 'oldest') {
            const direction = query.order === 'newest' ? 'desc' : 'asc';
            const [data, total] = await Promise.all([
                this.prisma.consultation.findMany({
                    where: baseWhere,
                    take,
                    skip,
                    orderBy: { createdAt: direction },
                    include,
                }),
                this.prisma.consultation.count({ where: baseWhere }),
            ]);
            return {
                data: data.map((c) => this.mapListItem(c)),
                pagination: {
                    page,
                    pageSize: take,
                    total,
                    totalPages: Math.ceil(total / take),
                },
            };
        }
        if (query.order === 'favorites') {
            const favoritesWhere: Prisma.ConsultationWhereInput = {
                ...baseWhere,
                favorites: { some: {} },
            };
            const nonFavoritesWhere: Prisma.ConsultationWhereInput = {
                ...baseWhere,
                favorites: { none: {} },
            };
            const [totalFavorites, totalNonFavorites] = await Promise.all([
                this.prisma.consultation.count({ where: favoritesWhere }),
                this.prisma.consultation.count({ where: nonFavoritesWhere }),
            ]);
            const total = totalFavorites + totalNonFavorites;
            let remainingSkip = skip;
            let remainingTake = take;
            const favoritesSkip = Math.min(remainingSkip, totalFavorites);
            const favoritesTake = remainingSkip >= totalFavorites
                ? 0
                : Math.min(remainingTake, totalFavorites - favoritesSkip);
            remainingSkip = Math.max(remainingSkip - totalFavorites, 0);
            remainingTake = Math.max(remainingTake - favoritesTake, 0);
            const nonFavoritesSkip = Math.min(remainingSkip, totalNonFavorites);
            const nonFavoritesTake = remainingSkip >= totalNonFavorites
                ? 0
                : Math.min(remainingTake, totalNonFavorites - nonFavoritesSkip);
            const [favorites, nonFavorites] = await Promise.all([
                favoritesTake > 0
                    ? this.prisma.consultation.findMany({
                        where: favoritesWhere,
                        orderBy: { createdAt: 'desc' },
                        take: favoritesTake,
                        skip: favoritesSkip,
                        include,
                    })
                    : Promise.resolve([]),
                nonFavoritesTake > 0
                    ? this.prisma.consultation.findMany({
                        where: nonFavoritesWhere,
                        orderBy: { createdAt: 'desc' },
                        take: nonFavoritesTake,
                        skip: nonFavoritesSkip,
                        include,
                    })
                    : Promise.resolve([]),
            ]);
            const data = [...favorites, ...nonFavorites];
            return {
                data: data.map((c) => this.mapListItem(c)),
                pagination: {
                    page,
                    pageSize: take,
                    total,
                    totalPages: Math.ceil(total / take),
                },
            };
        }
        const sort = this.buildSort(query.sortBy, query.sortDirection);
        if (sort) {
            const [data, total] = await Promise.all([
                this.prisma.consultation.findMany({
                    where: baseWhere,
                    take,
                    skip,
                    orderBy: sort,
                    include,
                }),
                this.prisma.consultation.count({ where: baseWhere }),
            ]);
            return {
                data: data.map((c) => this.mapListItem(c)),
                pagination: {
                    page,
                    pageSize: take,
                    total,
                    totalPages: Math.ceil(total / take),
                },
            };
        }
        if (query.showCompleted) {
            const activeWhere: Prisma.ConsultationWhereInput = {
                ...baseWhere,
                completedAt: null,
            };
            const completedWhere: Prisma.ConsultationWhereInput = {
                ...baseWhere,
                completedAt: { not: null },
            };
            const [totalActive, totalCompleted] = await Promise.all([
                this.prisma.consultation.count({ where: activeWhere }),
                this.prisma.consultation.count({ where: completedWhere }),
            ]);
            const total = totalActive + totalCompleted;
            let activeSkip = 0;
            let activeTake = 0;
            let completedSkip = 0;
            let completedTake = 0;
            if (skip < totalActive) {
                activeSkip = skip;
                activeTake = Math.min(take, totalActive - activeSkip);
            }
            if (activeTake < take) {
                completedSkip = Math.max(skip - totalActive, 0);
                completedTake = take - activeTake;
            }
            const [active, completed] = await Promise.all([
                activeTake > 0
                    ? this.prisma.consultation.findMany({
                        where: activeWhere,
                        orderBy: { createdAt: 'asc' },
                        take: activeTake,
                        skip: activeSkip,
                        include,
                    })
                    : Promise.resolve([]),
                completedTake > 0
                    ? this.prisma.consultation.findMany({
                        where: completedWhere,
                        orderBy: { completedAt: 'desc' },
                        take: completedTake,
                        skip: completedSkip,
                        include,
                    })
                    : Promise.resolve([]),
            ]);
            const data = [...active, ...completed];
            return {
                data: data.map((c) => this.mapListItem(c)),
                pagination: {
                    page,
                    pageSize: take,
                    total,
                    totalPages: Math.ceil(total / take),
                },
            };
        }
        const [data, total] = await Promise.all([
            this.prisma.consultation.findMany({
                where: baseWhere,
                take,
                skip,
                orderBy: { createdAt: 'desc' },
                include,
            }),
            this.prisma.consultation.count({ where: baseWhere }),
        ]);
        return {
            data: data.map((c) => this.mapListItem(c)),
            pagination: {
                page,
                pageSize: take,
                total,
                totalPages: Math.ceil(total / take),
            },
        };
    }
    async findOne(userId: string, id: string) {
        const consultation = await this.prisma.consultation.findFirst({
            where: { id, doctorId: userId },
            include: {
                doctor: {
                    select: { id: true, name: true, gender: true, specialty: true, crm: true },
                },
                patient: {
                    select: {
                        id: true,
                        name: true,
                        cpf: true,
                        birthDate: true,
                        phone: true,
                        street: true,
                        number: true,
                        complement: true,
                        neighborhood: true,
                        city: true,
                        state: true,
                        medicalData: true,
                        aiSummary: true,
                    },
                },
            },
        });
        if (!consultation) {
            throw new NotFoundException('Consulta não encontrada');
        }
        return consultation;
    }
    async updateTranscription(userId: string, id: string, text: string) {
        const consultation = await this.findOne(userId, id);
        this.assertClinicalDataMutable(consultation.completedAt);
        const existingText = (consultation.transcriptionText || '').trim();
        const newText = (text || '').trim();
        if (!newText || existingText.includes(newText)) {
            return consultation;
        }
        const finalText = !existingText
            ? newText
            : newText.includes(existingText)
                ? newText
                : `${existingText}\n\n${newText}`;
        const updated = await this.prisma.$transaction(async (tx) => {
            await this.prisma.assertUserWritable(tx, userId);
            return tx.consultation.update({
                where: { id },
                data: {
                    transcriptionText: finalText,
                    transcriptionWordCount: this.countWords(finalText),
                    transcriptionUpdatedAt: new Date(),
                },
            });
        });
        this.eventsService.emit(id, {
            type: 'transcription_updated',
            data: { transcriptionText: finalText },
        });
        return updated;
    }
    private countWords(text: string): number {
        return text.trim() ? text.trim().split(/\s+/).length : 0;
    }
    async incrementAudioSecondsTotal(userId: string, id: string, deltaSeconds: number) {
        const consultation = await this.findOne(userId, id);
        this.assertClinicalDataMutable(consultation.completedAt);
        const delta = Number.isFinite(deltaSeconds) ? Math.max(0, Math.trunc(deltaSeconds)) : 0;
        if (!delta)
            return;
        await this.prisma.fencedWrite(userId, (tx) => tx.consultation.update({
            where: { id },
            data: { audioSecondsTotal: { increment: delta } },
        }));
    }
    async complete(userId: string, id: string) {
        const consultation = await this.findOne(userId, id);
        if (consultation.completedAt) {
            throw new BadRequestException('Consulta já está finalizada');
        }
        await this.prisma.fencedWrite(userId, (tx) => tx.consultation.update({
            where: { id },
            data: { completedAt: new Date() },
        }));
        if (consultation.patientId) {
            this.autoUpdatePatientData(userId, id, consultation.patientId).catch(() => {
            });
        }
        return { message: 'Consulta finalizada com sucesso' };
    }
    async saveTranscription(userId: string, id: string, text: string): Promise<{
        consultation: any;
    }> {
        await this.updateTranscription(userId, id, text);
        return {
            consultation: await this.findOne(userId, id),
        };
    }
    async getStats(userId: string, query: {
        start?: string;
        end?: string;
        today?: string;
    }) {
        const where: Prisma.ConsultationWhereInput = { doctorId: userId };
        if (query.start || query.end) {
            const dateFilter: Prisma.DateTimeFilter = {};
            if (query.start)
                dateFilter.gte = this.getUtcDateRange(query.start).startOfDay;
            if (query.end)
                dateFilter.lte = this.getUtcDateRange(query.end).endOfDay;
            where.createdAt = dateFilter;
        }
        const todayWhere: Prisma.ConsultationWhereInput | null = query.today
            ? {
                doctorId: userId,
                createdAt: {
                    gte: this.getUtcDateRange(query.today).startOfDay,
                    lte: this.getUtcDateRange(query.today).endOfDay,
                },
            }
            : null;
        const securityWhere: Prisma.ConsultationWhereInput = { ...where, NOT: { securityIgnored: true } };
        const [aggregate, totalDocuments, todayCount, consultationsData, securityTotal, consultationsWithDocsCount] = await Promise.all([
            this.prisma.consultation.aggregate({
                where,
                _count: { id: true },
                _sum: { audioSecondsTotal: true, transcriptionWordCount: true },
                _avg: { audioSecondsTotal: true },
            }),
            this.prisma.document.count({
                where: { consultation: where },
            }),
            todayWhere
                ? this.prisma.consultation.count({ where: todayWhere })
                : Promise.resolve(0),
            this.prisma.consultation.findMany({
                where,
                select: { documentAlerts: true, relevantFiles: true, createdAt: true },
            }),
            this.prisma.consultation.count({ where: securityWhere }),
            this.prisma.consultation.count({
                where: { ...securityWhere, documents: { some: {} } },
            }),
        ]);
        let totalAlerts = 0;
        let criticalAlerts = 0;
        let highAlerts = 0;
        let mediumAlerts = 0;
        let lowAlerts = 0;
        let consultationsWithAlerts = 0;
        let examesTranscritos = 0;
        const dayCounts: Record<string, number> = {};
        const dateCounts: Record<string, number> = {};
        for (const c of consultationsData) {
            const alertsJson = c.documentAlerts as any;
            if (alertsJson?.byDocument) {
                let consultationAlertCount = 0;
                for (const doc of Object.values(alertsJson.byDocument) as any[]) {
                    const docAlerts: any[] = doc?.alerts ?? [];
                    consultationAlertCount += docAlerts.length;
                    criticalAlerts += docAlerts.filter((a: any) => a.level === 'critical').length;
                    highAlerts += docAlerts.filter((a: any) => a.level === 'high').length;
                    mediumAlerts += docAlerts.filter((a: any) => a.level === 'medium').length;
                    lowAlerts += docAlerts.filter((a: any) => a.level === 'low').length;
                }
                totalAlerts += consultationAlertCount;
                if (consultationAlertCount > 0)
                    consultationsWithAlerts++;
            }
            const files = c.relevantFiles as any;
            if (Array.isArray(files)) {
                examesTranscritos += files.filter((f: any) => f.status === 'completed').length;
            }
            const weekday = c.createdAt.getDay();
            dayCounts[weekday] = (dayCounts[weekday] ?? 0) + 1;
            const dateStr = c.createdAt.toISOString().split('T')[0];
            dateCounts[dateStr] = (dateCounts[dateStr] ?? 0) + 1;
        }
        const totalWords = aggregate._sum.transcriptionWordCount ?? 0;
        let mostProductiveDay: {
            weekday: number;
            count: number;
        } | null = null;
        for (const [wd, count] of Object.entries(dayCounts)) {
            if (!mostProductiveDay || count > mostProductiveDay.count) {
                mostProductiveDay = { weekday: Number(wd), count };
            }
        }
        const total = aggregate._count.id;
        const securityRate = securityTotal > 0 ? Math.round((consultationsWithDocsCount / securityTotal) * 100) : 0;
        const alertRate = total > 0 ? Math.round((consultationsWithAlerts / total) * 100) : 0;
        const dailyCounts = Object.entries(dateCounts)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([date, count]) => ({ date, count }));
        return {
            total,
            totalAudioSeconds: aggregate._sum.audioSecondsTotal ?? 0,
            avgAudioSeconds: Math.round(aggregate._avg.audioSecondsTotal ?? 0),
            totalDocuments,
            todayCount,
            totalAlerts,
            criticalAlerts,
            highAlerts,
            mediumAlerts,
            lowAlerts,
            alertRate,
            totalWords,
            examesTranscritos,
            mostProductiveDay,
            securityRate,
            securityTotal,
            consultationsWithDocsCount,
            dailyCounts,
        };
    }
    async getRecent(userId: string, limit: number = 10) {
        const results = await this.prisma.consultation.findMany({
            where: { doctorId: userId },
            orderBy: [{ startedAt: 'desc' }, { createdAt: 'desc' }],
            take: limit,
            select: {
                id: true,
                title: true,
                createdAt: true,
                startedAt: true,
                patientId: true,
                patient: { select: { name: true } },
                _count: { select: { documents: true } },
            },
        });
        return results.map((c) => ({
            id: c.id,
            title: c.title,
            createdAt: c.createdAt,
            startedAt: c.startedAt,
            patientId: c.patientId,
            patientName: c.patient?.name ?? null,
            documentsCount: c._count.documents,
        }));
    }
    async toggleFavorite(userId: string, consultationId: string) {
        await this.findOne(userId, consultationId);
        const existing = await this.prisma.consultationFavorite.findUnique({
            where: { consultationId },
            select: { id: true },
        });
        if (existing) {
            await this.prisma.consultationFavorite.delete({
                where: { consultationId },
            });
            return { isFavorite: false };
        }
        await this.prisma.consultationFavorite.create({
            data: { consultationId },
        });
        return { isFavorite: true };
    }
    async toggleSecurityIgnore(userId: string, consultationId: string) {
        const consultation = await this.findOne(userId, consultationId);
        const updated = await this.prisma.fencedWrite<{
            securityIgnored: boolean;
        }>(userId, (tx) => tx.consultation.update({
            where: { id: consultationId },
            data: { securityIgnored: !consultation.securityIgnored },
            select: { securityIgnored: true },
        }));
        return { securityIgnored: updated.securityIgnored };
    }
    async updateTitle(userId: string, consultationId: string, title: string) {
        await this.findOne(userId, consultationId);
        await this.prisma.$transaction(async (tx) => {
            await this.prisma.assertUserWritable(tx, userId);
            await tx.consultation.update({
                where: { id: consultationId },
                data: { title: title.trim() || null },
            });
        });
        return { success: true };
    }
    async updateRelevantInfo(userId: string, consultationId: string, relevantInfo: string) {
        await this.findOne(userId, consultationId);
        await this.prisma.$transaction(async (tx) => {
            await this.prisma.assertUserWritable(tx, userId);
            await tx.consultation.update({
                where: { id: consultationId },
                data: { relevantInfo },
            });
        });
        return { success: true };
    }
    async processRelevantFile(userId: string, consultationId: string, file: Express.Multer.File): Promise<ProcessRelevantFileResponseDto> {
        const consultation = await this.findOne(userId, consultationId);
        const allowedMimeTypes = [
            'application/pdf',
            'image/jpeg',
            'image/jpg',
            'image/png',
            'image/webp',
        ];
        if (!allowedMimeTypes.includes(file.mimetype)) {
            throw new BadRequestException('Formato de arquivo não suportado. Use PDF ou imagens (JPG, PNG, WEBP).');
        }
        const MAX_RELEVANT_FILE_SIZE = 20 * 1024 * 1024;
        if (file.size > MAX_RELEVANT_FILE_SIZE) {
            throw new BadRequestException('Arquivo muito grande. Tamanho máximo permitido: 20 MB.');
        }
        validateFileMagicBytes(file);
        try {
            this.logger.log(`Uploading relevant file [${file.mimetype}, ${file.size}B] to Google Files for consultation ${consultationId}`);
            const googleFile = await this.uploadRelevantFileToGoogleFiles(file);
            const result = await this.agentsClient.processRelevantFileWithFileUri({
                fileUri: googleFile.fileUri,
                fileName: googleFile.fileName,
                mimeType: file.mimetype,
                originalFileName: file.originalname,
            }, {
                userId,
                consultationId,
                meta: {
                    fileName: file.originalname,
                    fileSize: file.size,
                    mimeType: file.mimetype,
                    googleFileName: googleFile.fileName,
                    uploadMode: 'google_files_uri',
                },
            });
            const fileId = uuidv4();
            const fileMetadata = {
                id: fileId,
                name: file.originalname,
                size: file.size,
                extractedText: result.extractedText,
                status: 'completed',
                uploadedAt: new Date().toISOString(),
            };
            const currentFiles = (consultation.relevantFiles as any[]) || [];
            const updatedFiles = [...currentFiles, fileMetadata];
            const separator = '\n\n---\n\n';
            const currentRelevantInfo = ((consultation.relevantInfo as string) || '').trim();
            const updatedRelevantInfo = currentRelevantInfo
                ? `${currentRelevantInfo}${separator}${result.extractedText}`
                : result.extractedText;
            await this.prisma.$transaction(async (tx) => {
                await this.prisma.assertUserWritable(tx, userId);
                await tx.consultation.update({
                    where: { id: consultationId },
                    data: {
                        relevantFiles: updatedFiles as any,
                        relevantInfo: updatedRelevantInfo,
                    },
                });
            });
            this.eventsService.emit(consultationId, {
                type: 'relevant_file_processed',
                data: { ...fileMetadata, relevantInfo: updatedRelevantInfo },
            });
            this.logger.log(`Successfully processed file [${file.mimetype}] for consultation ${consultationId}`);
            return {
                id: fileId,
                name: file.originalname,
                size: file.size,
                url: null,
                extractedText: result.extractedText,
                relevantInfo: updatedRelevantInfo,
                status: 'completed',
                uploadedAt: fileMetadata.uploadedAt,
            };
        }
        catch (error) {
            const errorMessage = error instanceof Error ? error.message : String(error ?? 'Unknown error');
            const errorStack = error instanceof Error ? error.stack : undefined;
            this.logger.error(`Failed to process relevant file for consultation ${consultationId}`, errorStack || errorMessage);
            if (error instanceof HttpException) {
                throw error;
            }
            throw new BadRequestException('Falha ao processar o arquivo. Verifique o formato e tente novamente.');
        }
    }
    async processRelevantFiles(userId: string, consultationId: string, files: Express.Multer.File[]): Promise<ProcessRelevantFileBatchItemDto[]> {
        if (!files || files.length === 0) {
            throw new BadRequestException('Nenhum arquivo foi enviado.');
        }
        if (files.length > 10) {
            throw new BadRequestException('Máximo de 10 arquivos por requisição.');
        }
        const results: ProcessRelevantFileBatchItemDto[] = [];
        for (const file of files) {
            try {
                const r = await this.processRelevantFile(userId, consultationId, file);
                results.push({ ...r });
            }
            catch (error) {
                const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido ao processar o arquivo.';
                results.push({
                    id: uuidv4(),
                    name: file.originalname,
                    size: file.size,
                    url: null,
                    extractedText: '',
                    relevantInfo: '',
                    status: 'error',
                    uploadedAt: new Date().toISOString(),
                    errorMessage,
                });
            }
        }
        return results;
    }
    private async uploadRelevantFileToGoogleFiles(file: Express.Multer.File): Promise<{
        fileUri: string;
        fileName: string;
    }> {
        const apiKey = this.config.get<string>('GOOGLE_API_KEY');
        if (!apiKey) {
            throw new BadGatewayException('GOOGLE_API_KEY não configurada');
        }
        const mimeType = file.mimetype || 'application/octet-stream';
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
                    displayName: `relevant-${Date.now()}-${sanitizeFileName(file.originalname)}`,
                    mimeType,
                },
            }),
        });
        if (!initResponse.ok) {
            const error = await initResponse.text();
            throw new BadGatewayException(`Falha ao iniciar upload no Google Files: ${error}`);
        }
        const uploadUrl = initResponse.headers.get('x-goog-upload-url');
        if (!uploadUrl) {
            throw new BadGatewayException('URL de upload não retornada pelo Google Files');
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
            throw new BadGatewayException(`Falha ao enviar arquivo para Google Files: ${error}`);
        }
        const result = await uploadResponse.json();
        const fileUri = result?.file?.uri;
        const fileName = result?.file?.name;
        if (!fileUri || !fileName) {
            throw new BadGatewayException('Resposta inválida do Google Files (uri/name ausentes)');
        }
        return { fileUri, fileName };
    }
    async getRelevantFileUrl(userId: string, consultationId: string, fileId: string): Promise<{
        url: string;
    }> {
        const consultation = await this.prisma.consultation.findFirst({
            where: { id: consultationId, doctorId: userId },
            select: { id: true, relevantFiles: true },
        });
        if (!consultation) {
            throw new NotFoundException('Consulta não encontrada.');
        }
        const files = (consultation.relevantFiles as any[]) || [];
        const file = files.find((f) => f.id === fileId);
        if (!file || !file.storageKey) {
            throw new NotFoundException('Arquivo não encontrado.');
        }
        const url = await this.storage.getSignedUrl(file.storageKey, 3600 * 24);
        return { url };
    }
    async deleteRelevantFile(userId: string, consultationId: string, fileId: string): Promise<{
        success: boolean;
    }> {
        const consultation = await this.prisma.consultation.findFirst({
            where: { id: consultationId, doctorId: userId },
            select: { id: true, relevantFiles: true, relevantInfo: true },
        });
        if (!consultation) {
            throw new NotFoundException('Consulta não encontrada.');
        }
        const files = (consultation.relevantFiles as any[]) || [];
        const file = files.find((f) => f.id === fileId);
        if (!file) {
            throw new NotFoundException('Arquivo não encontrado.');
        }
        if (file.storageKey) {
            try {
                this.logger.log(`Attempting to delete file from storage: ${file.storageKey}`);
                await this.storage.deleteFile(file.storageKey);
                this.logger.log(`Successfully deleted file from storage: ${file.storageKey}`);
            }
            catch (error) {
                this.logger.error(`Failed to delete file from storage: ${file.storageKey}`, error);
            }
        }
        let updatedRelevantInfo = consultation.relevantInfo || '';
        if (file.extractedText && updatedRelevantInfo) {
            const separator = '\n\n---\n\n';
            const textWithSeparators = [
                `${separator}${file.extractedText}${separator}`,
                `${separator}${file.extractedText}`,
                `${file.extractedText}${separator}`,
                file.extractedText,
            ];
            for (const variant of textWithSeparators) {
                if (updatedRelevantInfo.includes(variant)) {
                    updatedRelevantInfo = updatedRelevantInfo.replace(variant, '').trim();
                    break;
                }
            }
        }
        const updatedFiles = files.filter((f) => f.id !== fileId);
        await this.prisma.$transaction(async (tx) => {
            await this.prisma.assertUserWritable(tx, userId);
            await tx.consultation.update({
                where: { id: consultationId },
                data: {
                    relevantFiles: updatedFiles as any,
                    relevantInfo: updatedRelevantInfo,
                },
            });
        });
        this.logger.log(`Deleted relevant file ${fileId} from consultation ${consultationId}`);
        return { success: true };
    }
    async analyzeDocumentAlerts(userId: string, consultationId: string) {
        const consultation = await this.prisma.consultation.findFirst({
            where: { id: consultationId, doctorId: userId },
            select: {
                id: true,
                transcriptionText: true,
                relevantInfo: true,
                documentAlerts: true,
                documents: {
                    select: { id: true, type: true, markdown: true, structuredData: true },
                },
            },
        });
        if (!consultation) {
            throw new NotFoundException('Consulta não encontrada');
        }
        if (!consultation.transcriptionText) {
            throw new BadRequestException('Consulta não possui transcrição');
        }
        const ANALYZABLE_TYPES = ['PRESCRIPTION', 'EXAM_REQUEST', 'REFERRAL'];
        const analyzableDocuments = consultation.documents.filter((doc) => ANALYZABLE_TYPES.includes(doc.type) && ((doc.markdown && doc.markdown.trim().length > 0) ||
            (doc.structuredData && Object.keys(doc.structuredData as object).length > 0)));
        if (analyzableDocuments.length === 0) {
            const emptyResult = {
                byDocument: {},
                lastAnalyzedAt: new Date().toISOString(),
            };
            await this.prisma.$transaction(async (tx) => {
                await this.prisma.assertUserWritable(tx, userId);
                await tx.consultation.update({
                    where: { id: consultationId },
                    data: {
                        documentAlerts: emptyResult,
                        documentAlertsUpdatedAt: new Date(),
                    },
                });
            });
            return { alerts: emptyResult };
        }
        type ExistingAlertsStructure = {
            byDocument: Record<string, {
                alerts: Array<{
                    id: string;
                    dismissed: boolean;
                    level: string;
                    title: string;
                    description: string;
                    suggestion: string;
                }>;
                generatedAt: string;
            }>;
            lastAnalyzedAt: string;
        };
        const dismissedAlerts: Array<{
            documentId: string;
            title: string;
            description: string;
        }> = [];
        if (consultation.documentAlerts) {
            const existingAlerts = consultation.documentAlerts as ExistingAlertsStructure;
            if (existingAlerts.byDocument) {
                for (const [docId, entry] of Object.entries(existingAlerts.byDocument)) {
                    for (const alert of entry.alerts) {
                        if (alert.dismissed) {
                            dismissedAlerts.push({
                                documentId: docId,
                                title: alert.title,
                                description: alert.description,
                            });
                        }
                    }
                }
            }
        }
        const response = await this.agentsClient.analyzeDocumentAlerts({
            transcription: consultation.transcriptionText,
            relevantInfo: consultation.relevantInfo || undefined,
            documents: analyzableDocuments.map((doc) => ({
                id: doc.id,
                type: doc.type,
                markdown: doc.markdown && doc.markdown.trim().length > 0
                    ? doc.markdown
                    : JSON.stringify(doc.structuredData),
            })),
            patientContext: {},
            dismissedAlerts: dismissedAlerts.length > 0 ? dismissedAlerts : undefined,
        }, {
            userId,
            consultationId,
            meta: { documentsAnalyzed: analyzableDocuments.length },
        });
        await this.prisma.$transaction(async (tx) => {
            await this.prisma.assertUserWritable(tx, userId);
            await tx.consultation.update({
                where: { id: consultationId },
                data: {
                    documentAlerts: response.alerts,
                    documentAlertsUpdatedAt: new Date(),
                },
            });
        });
        this.logger.log(`Analyzed document alerts for consultation ${consultationId}`);
        return { alerts: response.alerts };
    }
    async dismissAlert(userId: string, consultationId: string, documentId: string, alertId: string) {
        const consultation = await this.prisma.consultation.findFirst({
            where: { id: consultationId, doctorId: userId },
            select: { documentAlerts: true },
        });
        if (!consultation) {
            throw new NotFoundException('Consulta não encontrada');
        }
        if (!consultation.documentAlerts) {
            throw new BadRequestException('Consulta não possui alertas');
        }
        type AlertsStructure = {
            byDocument: Record<string, {
                alerts: Array<{
                    id: string;
                    dismissed: boolean;
                    level: string;
                    title: string;
                    description: string;
                    suggestion: string;
                }>;
                generatedAt: string;
            }>;
            lastAnalyzedAt: string;
        };
        const alerts = consultation.documentAlerts as AlertsStructure;
        const docAlerts = alerts.byDocument?.[documentId];
        if (!docAlerts) {
            throw new NotFoundException('Documento não encontrado nos alertas');
        }
        const alertIndex = docAlerts.alerts.findIndex((a) => a.id === alertId);
        if (alertIndex === -1) {
            throw new NotFoundException('Alerta não encontrado');
        }
        alerts.byDocument[documentId].alerts[alertIndex].dismissed = true;
        await this.prisma.$transaction(async (tx) => {
            await this.prisma.assertUserWritable(tx, userId);
            await tx.consultation.update({
                where: { id: consultationId },
                data: { documentAlerts: alerts },
            });
        });
        this.logger.log(`Dismissed alert ${alertId} for document ${documentId} in consultation ${consultationId}`);
        return { success: true };
    }
    private assertClinicalDataMutable(completedAt: Date | null) {
        if (completedAt) {
            throw new BadRequestException('Consulta não pode ser alterada após ser concluída');
        }
    }
    private buildSort(sortBy?: ListConsultationsDto['sortBy'], sortDirection: ListConsultationsDto['sortDirection'] = 'asc'): Prisma.ConsultationOrderByWithRelationInput | null {
        if (!sortBy)
            return null;
        const direction = sortDirection === 'desc' ? 'desc' : 'asc';
        switch (sortBy) {
            case 'datetime':
                return { createdAt: direction };
            case 'completedAt':
                return { completedAt: direction };
            default:
                return null;
        }
    }
    private getUtcDateRange(dateStr: string) {
        const [year, month, day] = dateStr.split('-').map(Number);
        if (!year || !month || !day) {
            throw new BadRequestException('Data inválida');
        }
        const startOfDay = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
        const endOfDay = new Date(Date.UTC(year, month - 1, day, 23, 59, 59, 999));
        return { startOfDay, endOfDay };
    }
    private mapListItem(consultation: any) {
        const documentsCount = Number(consultation?._count?.documents || 0);
        const isFavorite = Array.isArray(consultation?.favorites) && consultation.favorites.length > 0;
        const { _count, favorites, ...rest } = consultation;
        return {
            ...rest,
            documentsCount,
            isFavorite,
        };
    }
    private async autoUpdatePatientData(userId: string, consultationId: string, patientId: string): Promise<void> {
        try {
            const consultation = await this.prisma.consultation.findFirst({
                where: { id: consultationId, doctorId: userId },
                select: {
                    transcriptionText: true,
                    documents: {
                        where: { type: 'PRESCRIPTION' },
                        select: { content: true },
                    },
                },
            });
            if (!consultation?.transcriptionText)
                return;
            const patient = await this.prisma.patient.findUnique({
                where: { id: patientId },
                select: { medicalData: true },
            });
            if (!patient)
                return;
            const medicalData = (patient.medicalData as Record<string, unknown>) ?? {};
            const prescriptions: Array<{
                pharmacologicalName: string;
                commercialName?: string;
                dose: string;
                dosage: string;
                duration?: string;
                observations?: string;
            }> = [];
            for (const doc of consultation.documents) {
                const content = doc.content as Record<string, unknown> | null;
                if (!content)
                    continue;
                const medications = content.medications;
                if (!Array.isArray(medications))
                    continue;
                for (const med of medications) {
                    if (med && typeof med === 'object') {
                        const m = med as Record<string, unknown>;
                        prescriptions.push({
                            pharmacologicalName: String(m.pharmacologicalName || ''),
                            commercialName: m.commercialName ? String(m.commercialName) : undefined,
                            dose: String(m.dose || ''),
                            dosage: String(m.dosage || ''),
                            duration: m.duration ? String(m.duration) : undefined,
                            observations: m.observations ? String(m.observations) : undefined,
                        });
                    }
                }
            }
            const result = await this.agentsClient.updatePatientData({
                transcription: consultation.transcriptionText,
                prescriptions,
                currentMedicalData: {
                    allergies: Array.isArray(medicalData.allergies) ? medicalData.allergies as string[] : [],
                    familyHistory: Array.isArray(medicalData.familyHistory) ? medicalData.familyHistory as string[] : [],
                    personalHistory: Array.isArray(medicalData.personalHistory) ? medicalData.personalHistory as string[] : [],
                    activeMedications: Array.isArray(medicalData.activeMedications) ? medicalData.activeMedications as string[] : [],
                    activeDiagnoses: Array.isArray(medicalData.activeDiagnoses) ? medicalData.activeDiagnoses as string[] : [],
                    surgicalHistory: Array.isArray(medicalData.surgicalHistory) ? medicalData.surgicalHistory as string[] : [],
                },
            }, { userId, consultationId });
            if (result.operations.length > 0) {
                await this.patientService.applyMedicalDataOperations(patientId, result.operations);
            }
        }
        catch (error: any) {
            this.logger.warn(`Patient data update failed for consultation ${consultationId}: ${error?.message}`);
        }
    }
}
function sanitizeFileName(value: string): string {
    return String(value || 'file')
        .replace(/[^a-zA-Z0-9._-]/g, '-')
        .slice(0, 120);
}
function validateFileMagicBytes(file: Express.Multer.File): void {
    const buf = file.buffer;
    if (!buf || buf.length < 4)
        return;
    const mime = file.mimetype.toLowerCase();
    if (mime === 'application/pdf') {
        if (buf.slice(0, 4).toString('ascii') !== '%PDF') {
            throw new BadRequestException('Conteúdo do arquivo não corresponde ao tipo PDF declarado.');
        }
        return;
    }
    if (mime === 'image/jpeg' || mime === 'image/jpg') {
        if (buf[0] !== 0xff || buf[1] !== 0xd8 || buf[2] !== 0xff) {
            throw new BadRequestException('Conteúdo do arquivo não corresponde ao tipo JPEG declarado.');
        }
        return;
    }
    if (mime === 'image/png') {
        const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
        const match = PNG_SIG.every((b, i) => buf[i] === b);
        if (!match) {
            throw new BadRequestException('Conteúdo do arquivo não corresponde ao tipo PNG declarado.');
        }
        return;
    }
    if (mime === 'image/webp') {
        const isRiff = buf.slice(0, 4).toString('ascii') === 'RIFF';
        const isWebp = buf.length >= 12 && buf.slice(8, 12).toString('ascii') === 'WEBP';
        if (!isRiff || !isWebp) {
            throw new BadRequestException('Conteúdo do arquivo não corresponde ao tipo WebP declarado.');
        }
        return;
    }
}
