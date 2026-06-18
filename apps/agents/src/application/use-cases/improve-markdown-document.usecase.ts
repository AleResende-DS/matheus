import { Inject, Injectable } from '@nestjs/common';
import type { ChatModelPort } from '../ports/chat-model.port';
import type { AiModelsPort } from '../ports/ai-models.port';
import { CHAT_MODEL, AI_MODELS } from '../tokens';
import { markdownDocumentImproveV1 } from '../prompt-core';
export type ImproveMarkdownDocumentInput = {
    consultationId: string;
    markdown: string;
    instructions?: string;
};
export type ImproveMarkdownDocumentResult = {
    markdown: string;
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
export class ImproveMarkdownDocumentUseCase {
    constructor(
    @Inject(CHAT_MODEL)
    private readonly chat: ChatModelPort, 
    @Inject(AI_MODELS)
    private readonly models: AiModelsPort) { }
    async execute(input: ImproveMarkdownDocumentInput): Promise<ImproveMarkdownDocumentResult> {
        const prompt = markdownDocumentImproveV1.build({
            markdown: input.markdown,
            instructions: input.instructions,
        });
        const result = await this.chat.generateText({
            system: prompt.system,
            user: prompt.user,
            model: this.models.getModel('IMPROVE_MARKDOWN_DOCUMENT'),
            temperature: prompt.temperature,
            maxTokens: prompt.maxTokens,
            timeoutMs: this.models.getTimeoutMs(),
            thinkingBudget: prompt.thinkingBudget,
        });
        return {
            markdown: markdownDocumentImproveV1.parse(result.text),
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
