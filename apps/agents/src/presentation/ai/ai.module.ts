import { Module } from '@nestjs/common';
import { LlmModule } from '../../infrastructure/llm/llm.module';
import { AiController } from './ai.controller';
import { TranscribeAudioUseCase } from '../../application/use-cases/transcribe-audio.usecase';
import { GeneratePatientSummaryUseCase } from '../../application/use-cases/generate-patient-summary.usecase';
import { ProcessRelevantFileUseCase } from '../../application/use-cases/process-relevant-file.use-case';
import { GenerateTemplateUseCase } from '../../application/use-cases/generate-template.usecase';
import { FormatTemplateUseCase } from '../../application/use-cases/format-template.usecase';
import { RefineTemplateUseCase } from '../../application/use-cases/refine-template.usecase';
import { AnalyzeDocumentAlertsUseCase } from '../../application/use-cases/analyze-document-alerts.usecase';
import { GenerateConsultationTitleUseCase } from '../../application/use-cases/generate-consultation-title.usecase';
import { UpdatePatientDataUseCase } from '../../application/use-cases/update-patient-data.usecase';
@Module({
    imports: [LlmModule],
    controllers: [AiController],
    providers: [
        TranscribeAudioUseCase,
        GeneratePatientSummaryUseCase,
        ProcessRelevantFileUseCase,
        GenerateTemplateUseCase,
        FormatTemplateUseCase,
        RefineTemplateUseCase,
        AnalyzeDocumentAlertsUseCase,
        GenerateConsultationTitleUseCase,
        UpdatePatientDataUseCase,
    ],
    exports: [
        TranscribeAudioUseCase,
        GeneratePatientSummaryUseCase,
        ProcessRelevantFileUseCase,
        GenerateTemplateUseCase,
        FormatTemplateUseCase,
        RefineTemplateUseCase,
        AnalyzeDocumentAlertsUseCase,
        GenerateConsultationTitleUseCase,
        UpdatePatientDataUseCase,
    ],
})
export class AiModule {
}
