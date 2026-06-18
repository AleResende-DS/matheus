import { Inject, Injectable } from '@nestjs/common';
import type { ChatModelPort } from '../ports/chat-model.port';
import type { AiModelsPort } from '../ports/ai-models.port';
import { CHAT_MODEL, AI_MODELS } from '../tokens';
import { templateFormatV1 } from '../prompt-core';
export interface FormatTemplateInput {
    content: string;
}
export interface FormatTemplateResult {
    content: string;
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
export class FormatTemplateUseCase {
    constructor(
    @Inject(CHAT_MODEL)
    private readonly chat: ChatModelPort, 
    @Inject(AI_MODELS)
    private readonly models: AiModelsPort) { }
    async execute(input: FormatTemplateInput): Promise<FormatTemplateResult> {
        const prompt = templateFormatV1.build({
            content: input.content,
        });
        const result = await this.chat.generateText({
            system: prompt.system,
            user: prompt.user,
            model: this.models.getModel('TEMPLATE_FORMAT'),
            temperature: prompt.temperature,
            maxTokens: prompt.maxTokens,
            timeoutMs: this.models.getTimeoutMs(),
            thinkingBudget: prompt.thinkingBudget,
        });
        const content = templateFormatV1.parse(result.text);
        return {
            content,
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
