import { Inject, Injectable } from '@nestjs/common';
import type { ChatModelPort } from '../ports/chat-model.port';
import type { AiModelsPort } from '../ports/ai-models.port';
import { CHAT_MODEL } from '../tokens';
import { AI_MODELS } from '../tokens';
import { patientSummaryV1 } from '../prompt-core';
export interface GeneratePatientSummaryInput {
    patientInfo: string;
    consultationsContext: string;
}
export interface GeneratePatientSummaryResult {
    summary: string;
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
}
@Injectable()
export class GeneratePatientSummaryUseCase {
    constructor(
    @Inject(CHAT_MODEL)
    private readonly chat: ChatModelPort, 
    @Inject(AI_MODELS)
    private readonly models: AiModelsPort) { }
    async execute(input: GeneratePatientSummaryInput): Promise<GeneratePatientSummaryResult> {
        const prompt = patientSummaryV1.build({
            patientInfo: input.patientInfo,
            consultationsContext: input.consultationsContext,
        });
        const result = await this.chat.generateText({
            system: prompt.system,
            user: prompt.user,
            model: this.models.getModel('PATIENT_SUMMARY'),
            temperature: prompt.temperature,
            maxTokens: prompt.maxTokens,
            timeoutMs: this.models.getTimeoutMs(),
            thinkingBudget: prompt.thinkingBudget,
        });
        const summary = patientSummaryV1.parse(result.text);
        return {
            summary,
            meta: {
                prompt: { id: prompt.ref.id, version: prompt.ref.version },
                provider: result.meta.provider,
                model: result.meta.model,
                usage: result.meta.usage
                    ? {
                        promptTokens: result.meta.usage.promptTokens,
                        outputTokens: result.meta.usage.outputTokens,
                        totalTokens: result.meta.usage.totalTokens,
                        raw: result.meta.usage.raw,
                    }
                    : undefined,
            },
        };
    }
}
