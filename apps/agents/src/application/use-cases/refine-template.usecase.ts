import { Inject, Injectable } from '@nestjs/common';
import type { ChatModelPort } from '../ports/chat-model.port';
import type { AiModelsPort } from '../ports/ai-models.port';
import { CHAT_MODEL, AI_MODELS } from '../tokens';
import { templateRefineV1 } from '../prompt-core';
import type { TemplateRefineOutput } from '../prompt-core/prompts/template-refine.v1';
export interface RefineTemplateInput {
    currentName: string;
    currentPrompt: string;
    instruction: string;
}
export interface RefineTemplateResult {
    template: TemplateRefineOutput;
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
export class RefineTemplateUseCase {
    constructor(
    @Inject(CHAT_MODEL)
    private readonly chat: ChatModelPort, 
    @Inject(AI_MODELS)
    private readonly models: AiModelsPort) { }
    async execute(input: RefineTemplateInput): Promise<RefineTemplateResult> {
        const prompt = templateRefineV1.build({
            currentName: input.currentName,
            currentPrompt: input.currentPrompt,
            instruction: input.instruction,
        });
        const result = await this.chat.generateJson<unknown>({
            system: prompt.system,
            user: prompt.user,
            model: this.models.getModel('TEMPLATE_REFINE'),
            temperature: prompt.temperature,
            maxTokens: prompt.maxTokens,
            responseMimeType: prompt.responseMimeType,
            timeoutMs: this.models.getTimeoutMs(),
            thinkingBudget: prompt.thinkingBudget,
        });
        const template = templateRefineV1.parse(result.json);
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
