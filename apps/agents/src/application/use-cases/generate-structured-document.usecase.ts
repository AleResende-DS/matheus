import { Inject, Injectable } from '@nestjs/common';
import type { ChatModelPort, ChatRunMeta } from '../ports/chat-model.port';
import type { AiModelsPort } from '../ports/ai-models.port';
import { CHAT_MODEL, AI_MODELS } from '../tokens';
import { structuredPrescriptionGenerateV1 } from '../prompt-core';
import { structuredExamRequestGenerateV1 } from '../prompt-core';
import { structuredCertificateGenerateV1 } from '../prompt-core';
import { structuredReferralGenerateV1 } from '../prompt-core';
import type { PrescriptionData, ExamRequestData, CertificateData, ReferralData, StructuredDocumentData } from '@yourbrand/shared';
export type GenerateStructuredDocumentInput = {
    consultationId: string;
    documentType: 'PRESCRIPTION' | 'EXAM_REQUEST' | 'CERTIFICATE' | 'REFERRAL';
    transcription: string;
    relevantInfo?: string;
};
export type GenerateStructuredDocumentResult = {
    structuredData: StructuredDocumentData;
    meta: {
        prompt: {
            id: string;
            version: number;
        };
        provider: string;
        model: string;
        usage?: {
            promptTokens?: number;
            outputTokens?: number;
            totalTokens?: number;
            raw?: unknown;
        };
    };
};
@Injectable()
export class GenerateStructuredDocumentUseCase {
    constructor(
    @Inject(CHAT_MODEL)
    private readonly chat: ChatModelPort, 
    @Inject(AI_MODELS)
    private readonly models: AiModelsPort) { }
    async execute(input: GenerateStructuredDocumentInput): Promise<GenerateStructuredDocumentResult> {
        const model = this.models.getModel('STRUCTURED_DOCUMENT_GENERATE');
        const timeoutMs = this.models.getTimeoutMs();
        let structuredData: StructuredDocumentData;
        let promptRef: {
            id: string;
            version: number;
        };
        let chatMeta: ChatRunMeta;
        switch (input.documentType) {
            case 'PRESCRIPTION': {
                const prompt = structuredPrescriptionGenerateV1.build({
                    transcription: input.transcription,
                    relevantInfo: input.relevantInfo,
                });
                const result = await this.chat.generateJson<PrescriptionData>({
                    system: prompt.system,
                    user: prompt.user,
                    model,
                    temperature: prompt.temperature,
                    maxTokens: prompt.maxTokens,
                    responseMimeType: prompt.responseMimeType,
                    responseSchema: prompt.responseSchema,
                    timeoutMs,
                });
                const data = structuredPrescriptionGenerateV1.parse(result.json);
                structuredData = { type: 'PRESCRIPTION', data };
                promptRef = { id: prompt.ref.id, version: prompt.ref.version };
                chatMeta = result.meta;
                break;
            }
            case 'EXAM_REQUEST': {
                const prompt = structuredExamRequestGenerateV1.build({
                    transcription: input.transcription,
                    relevantInfo: input.relevantInfo,
                });
                const result = await this.chat.generateJson<ExamRequestData>({
                    system: prompt.system,
                    user: prompt.user,
                    model,
                    temperature: prompt.temperature,
                    maxTokens: prompt.maxTokens,
                    responseMimeType: prompt.responseMimeType,
                    responseSchema: prompt.responseSchema,
                    timeoutMs,
                });
                const data = structuredExamRequestGenerateV1.parse(result.json);
                structuredData = { type: 'EXAM_REQUEST', data };
                promptRef = { id: prompt.ref.id, version: prompt.ref.version };
                chatMeta = result.meta;
                break;
            }
            case 'CERTIFICATE': {
                const prompt = structuredCertificateGenerateV1.build({
                    transcription: input.transcription,
                    relevantInfo: input.relevantInfo,
                });
                const result = await this.chat.generateJson<CertificateData>({
                    system: prompt.system,
                    user: prompt.user,
                    model,
                    temperature: prompt.temperature,
                    maxTokens: prompt.maxTokens,
                    responseMimeType: prompt.responseMimeType,
                    responseSchema: prompt.responseSchema,
                    timeoutMs,
                });
                const data = structuredCertificateGenerateV1.parse(result.json);
                structuredData = { type: 'CERTIFICATE', data };
                promptRef = { id: prompt.ref.id, version: prompt.ref.version };
                chatMeta = result.meta;
                break;
            }
            case 'REFERRAL': {
                const prompt = structuredReferralGenerateV1.build({
                    transcription: input.transcription,
                    relevantInfo: input.relevantInfo,
                });
                const result = await this.chat.generateJson<ReferralData>({
                    system: prompt.system,
                    user: prompt.user,
                    model,
                    temperature: prompt.temperature,
                    maxTokens: prompt.maxTokens,
                    responseMimeType: prompt.responseMimeType,
                    responseSchema: prompt.responseSchema,
                    timeoutMs,
                });
                const data = structuredReferralGenerateV1.parse(result.json);
                structuredData = { type: 'REFERRAL', data };
                promptRef = { id: prompt.ref.id, version: prompt.ref.version };
                chatMeta = result.meta;
                break;
            }
        }
        return {
            structuredData,
            meta: {
                prompt: promptRef,
                provider: chatMeta.provider,
                model: chatMeta.model,
                usage: chatMeta.usage
                    ? {
                        promptTokens: chatMeta.usage.promptTokens,
                        outputTokens: chatMeta.usage.outputTokens,
                        totalTokens: chatMeta.usage.totalTokens,
                        raw: chatMeta.usage.raw,
                    }
                    : undefined,
            },
        };
    }
}
