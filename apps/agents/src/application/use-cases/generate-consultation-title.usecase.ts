import { Inject, Injectable } from '@nestjs/common';
import type { ChatModelPort } from '../ports/chat-model.port';
import type { AiModelsPort } from '../ports/ai-models.port';
import { CHAT_MODEL, AI_MODELS } from '../tokens';
import { consultationTitleGenerateV1, type ConsultationTitleGenerateInput } from '../prompt-core';
export type GenerateConsultationTitleResult = {
    title: string;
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
export class GenerateConsultationTitleUseCase {
    constructor(
    @Inject(CHAT_MODEL)
    private readonly chat: ChatModelPort, 
    @Inject(AI_MODELS)
    private readonly models: AiModelsPort) { }
    async execute(input: ConsultationTitleGenerateInput): Promise<GenerateConsultationTitleResult> {
        const prompt = consultationTitleGenerateV1.build(input);
        const result = await this.chat.generateText({
            system: prompt.system,
            user: prompt.user,
            model: this.models.getModel('CONSULTATION_TITLE_GENERATE'),
            temperature: prompt.temperature,
            timeoutMs: this.models.getTimeoutMs(),
        });
        return {
            title: consultationTitleGenerateV1.parse(result.text),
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
