import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AiModelsPort, AiUseCaseKey } from '../../application/ports/ai-models.port';
@Injectable()
export class AiModelsConfig implements AiModelsPort {
    constructor(private readonly config: ConfigService) { }
    getModel(key: AiUseCaseKey): string {
        switch (key) {
            case 'TRANSCRIPTION':
                return this.config.get<string>('AI_TRANSCRIPTION_MODEL') || 'gemini-2.5-flash-lite';
            case 'PATIENT_SUMMARY':
                return this.config.get<string>('AI_PATIENT_SUMMARY_MODEL') || 'gemini-2.5-flash-lite';
            case 'PROCESS_RELEVANT_FILE':
                return this.config.get<string>('AI_PROCESS_RELEVANT_FILE_MODEL') || 'gemini-2.5-flash-lite';
            case 'CONSULTATION_SUMMARY':
                return this.config.get<string>('AI_CONSULTATION_SUMMARY_MODEL') || 'gemini-2.5-flash-lite';
            case 'MARKDOWN_DOCUMENT_GENERATE':
                return this.config.get<string>('AI_MARKDOWN_DOCUMENT_MODEL') || 'gemini-2.5-flash-lite';
            case 'IMPROVE_MARKDOWN_DOCUMENT':
                return this.config.get<string>('AI_MARKDOWN_DOCUMENT_IMPROVE_MODEL') || 'gemini-2.5-flash-lite';
            case 'TEMPLATE_GENERATE':
                return this.config.get<string>('AI_TEMPLATE_GENERATE_MODEL') || 'gemini-2.5-flash-lite';
            case 'TEMPLATE_FORMAT':
                return this.config.get<string>('AI_TEMPLATE_FORMAT_MODEL') || 'gemini-2.5-flash-lite';
            case 'TEMPLATE_REFINE':
                return this.config.get<string>('AI_TEMPLATE_REFINE_MODEL') || 'gemini-2.5-flash-lite';
            case 'DOCUMENT_ALERTS_ANALYZE':
                return this.config.get<string>('AI_DOCUMENT_ALERTS_MODEL') || 'gemini-2.5-flash-lite';
            case 'CONSULTATION_TITLE_GENERATE':
                return this.config.get<string>('AI_CONSULTATION_TITLE_MODEL') || 'gemini-2.5-flash-lite';
            case 'PATIENT_INFO_EXTRACT':
                return this.config.get<string>('AI_PATIENT_INFO_EXTRACT_MODEL') || 'gemini-2.5-flash-lite';
            case 'STRUCTURED_DOCUMENT_GENERATE':
                return this.config.get<string>('AI_STRUCTURED_DOCUMENT_MODEL') || 'gemini-2.5-flash-lite';
            case 'PATIENT_DATA_UPDATE':
                return this.config.get<string>('AI_PATIENT_DATA_UPDATE_MODEL') || 'gemini-2.5-flash-lite';
            default:
                return 'gemini-2.5-flash-lite';
        }
    }
    getTimeoutMs(): number {
        const raw = this.config.get<string>('AI_TIMEOUT_MS') || '120000';
        const ms = Number(raw);
        if (!Number.isFinite(ms) || ms <= 0)
            return 120000;
        return ms;
    }
    getRetries(): number {
        const raw = this.config.get<string>('AI_RETRIES') || '0';
        const n = Number(raw);
        if (!Number.isFinite(n) || n < 0)
            return 0;
        return Math.floor(n);
    }
}
