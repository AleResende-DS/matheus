import { Inject, Injectable } from '@nestjs/common';
import type { ChatModelPort } from '../ports/chat-model.port';
import type { AiModelsPort } from '../ports/ai-models.port';
import { CHAT_MODEL, AI_MODELS } from '../tokens';
import { templateGenerateV1 } from '../prompt-core';
import type { TemplateGenerateOutput } from '../prompt-core/prompts/template-generate.v1';
export interface GenerateTemplateInput {
    description: string;
}
export interface GenerateTemplateResult {
    template: TemplateGenerateOutput;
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
export class GenerateTemplateUseCase {
    constructor(
    @Inject(CHAT_MODEL)
    private readonly chat: ChatModelPort, 
    @Inject(AI_MODELS)
    private readonly models: AiModelsPort) { }
    async execute(input: GenerateTemplateInput): Promise<GenerateTemplateResult> {
        const prompt = templateGenerateV1.build({
            description: input.description,
        });
        const result = await this.chat.generateJson<unknown>({
            system: prompt.system,
            user: prompt.user,
            model: this.models.getModel('TEMPLATE_GENERATE'),
            temperature: prompt.temperature,
            maxTokens: prompt.maxTokens,
            responseMimeType: prompt.responseMimeType,
            timeoutMs: this.models.getTimeoutMs(),
            thinkingBudget: prompt.thinkingBudget,
        });
        const template = templateGenerateV1.parse(result.json);
        return {
            template,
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
