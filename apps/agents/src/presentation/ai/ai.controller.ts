import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { TranscribeAudioUseCase } from '../../application/use-cases/transcribe-audio.usecase';
import { GeneratePatientSummaryUseCase } from '../../application/use-cases/generate-patient-summary.usecase';
import { ProcessRelevantFileUseCase } from '../../application/use-cases/process-relevant-file.use-case';
import { GenerateTemplateUseCase } from '../../application/use-cases/generate-template.usecase';
import { FormatTemplateUseCase } from '../../application/use-cases/format-template.usecase';
import { RefineTemplateUseCase } from '../../application/use-cases/refine-template.usecase';
import { AnalyzeDocumentAlertsUseCase } from '../../application/use-cases/analyze-document-alerts.usecase';
import { GenerateConsultationTitleUseCase } from '../../application/use-cases/generate-consultation-title.usecase';
import { UpdatePatientDataUseCase } from '../../application/use-cases/update-patient-data.usecase';
import { UpdatePatientDataDto } from './dto/update-patient-data.dto';
import { TranscribeAudioDto } from './dto/transcribe-audio.dto';
import { TranscribeWithFileUriDto } from './dto/transcribe-with-file-uri.dto';
import { GeneratePatientSummaryDto } from './dto/generate-patient-summary.dto';
import { ProcessRelevantFileDto, ProcessRelevantFileResponseDto } from './dto/process-relevant-file.dto';
import { ProcessRelevantFileWithFileUriDto } from './dto/process-relevant-file-with-file-uri.dto';
import { GenerateTemplateDto, GenerateTemplateResponseDto } from './dto/generate-template.dto';
import { FormatTemplateDto, FormatTemplateResponseDto } from './dto/format-template.dto';
import { RefineTemplateDto, RefineTemplateResponseDto } from './dto/refine-template.dto';
import { AnalyzeDocumentAlertsDto, AnalyzeDocumentAlertsResponseDto } from './dto/analyze-document-alerts.dto';
import { GenerateConsultationTitleDto } from './dto/generate-consultation-title.dto';
@ApiTags('ai')
@Controller('ai')
export class AiController {
    constructor(private readonly transcribeAudio: TranscribeAudioUseCase, private readonly generatePatientSummary: GeneratePatientSummaryUseCase, private readonly processRelevantFile: ProcessRelevantFileUseCase, private readonly generateTemplate: GenerateTemplateUseCase, private readonly formatTemplate: FormatTemplateUseCase, private readonly refineTemplate: RefineTemplateUseCase, private readonly analyzeDocumentAlerts: AnalyzeDocumentAlertsUseCase, private readonly generateConsultationTitle: GenerateConsultationTitleUseCase, private readonly updatePatientData: UpdatePatientDataUseCase) { }
    @Post('transcribe-audio')
    @ApiOperation({ summary: 'Transcrever áudio (interno, sem streaming real)' })
    async transcribe(
    @Body()
    dto: TranscribeAudioDto) {
        return this.transcribeAudio.execute(dto);
    }
    @Post('transcribe-with-file')
    @ApiOperation({ summary: 'Transcrever áudio usando fileUri do Google Files (sem base64)' })
    async transcribeWithFile(
    @Body()
    dto: TranscribeWithFileUriDto) {
        return this.transcribeAudio.executeWithFileUri({
            fileUri: dto.fileUri,
            fileName: dto.fileName,
            mimeType: dto.mimeType,
        });
    }
    @Post('patient-summary')
    @ApiOperation({ summary: 'Gerar resumo do paciente (interno)' })
    async patientSummary(
    @Body()
    dto: GeneratePatientSummaryDto) {
        return this.generatePatientSummary.execute(dto);
    }
    @Post('process-relevant-file')
    @ApiOperation({ summary: 'Processar arquivo relevante com AI document vision (interno)' })
    async processFile(
    @Body()
    dto: ProcessRelevantFileDto): Promise<ProcessRelevantFileResponseDto> {
        const fileBuffer = Buffer.from(dto.fileBase64, 'base64');
        const result = await this.processRelevantFile.execute({
            fileBuffer,
            fileName: dto.fileName,
            mimeType: dto.mimeType,
        });
        return {
            extractedText: result.extractedText,
            meta: result.meta,
        };
    }
    @Post('process-relevant-file-with-file')
    @ApiOperation({ summary: 'Processar arquivo relevante com fileUri do Google Files (interno, sem base64)' })
    async processFileWithFile(
    @Body()
    dto: ProcessRelevantFileWithFileUriDto): Promise<ProcessRelevantFileResponseDto> {
        const result = await this.processRelevantFile.executeWithFileUri({
            fileUri: dto.fileUri,
            googleFileName: dto.fileName,
            fileName: dto.originalFileName || dto.fileName,
            mimeType: dto.mimeType,
        });
        return {
            extractedText: result.extractedText,
            meta: result.meta,
        };
    }
    @Post('generate-template')
    @ApiOperation({ summary: 'Gerar template de documento com IA (interno)' })
    async generateTemplateEndpoint(
    @Body()
    dto: GenerateTemplateDto): Promise<GenerateTemplateResponseDto> {
        const result = await this.generateTemplate.execute(dto);
        return {
            name: result.template.name,
            prompt: result.template.prompt,
            meta: result.meta,
        };
    }
    @Post('format-template')
    @ApiOperation({ summary: 'Formatar template de documento com IA (interno)' })
    async formatTemplateEndpoint(
    @Body()
    dto: FormatTemplateDto): Promise<FormatTemplateResponseDto> {
        return this.formatTemplate.execute(dto);
    }
    @Post('refine-template')
    @ApiOperation({ summary: 'Refinar template de documento com IA (interno)' })
    async refineTemplateEndpoint(
    @Body()
    dto: RefineTemplateDto): Promise<RefineTemplateResponseDto> {
        const result = await this.refineTemplate.execute(dto);
        return {
            name: result.template.name,
            prompt: result.template.prompt,
            meta: result.meta,
        };
    }
    @Post('analyze-document-alerts')
    @ApiOperation({ summary: 'Analisar documentos e gerar alertas clínicos (interno)' })
    async analyzeAlertsEndpoint(
    @Body()
    dto: AnalyzeDocumentAlertsDto): Promise<AnalyzeDocumentAlertsResponseDto> {
        const result = await this.analyzeDocumentAlerts.execute(dto);
        return {
            alerts: result.alerts,
            meta: result.meta,
        };
    }
    @Post('generate-consultation-title')
    @ApiOperation({ summary: 'Gerar título curto para a consulta a partir da transcrição (interno)' })
    async generateTitleEndpoint(
    @Body()
    dto: GenerateConsultationTitleDto) {
        return this.generateConsultationTitle.execute(dto);
    }
    @Post('update-patient-data')
    async updatePatientDataEndpoint(
    @Body()
    dto: UpdatePatientDataDto) {
        return this.updatePatientData.execute({
            transcription: dto.transcription,
            prescriptions: dto.prescriptions,
            currentMedicalData: dto.currentMedicalData,
        });
    }
}
