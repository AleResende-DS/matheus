import { Inject, Injectable } from '@nestjs/common';
import type { ChatModelPort, ChatRunMeta } from '../ports/chat-model.port';
import type { AiModelsPort } from '../ports/ai-models.port';
import { CHAT_MODEL, AI_MODELS } from '../tokens';
import { markdownDocumentGenerateV1 } from '../prompt-core';
export type GenerateMarkdownDocumentInput = {
    consultationId: string;
    templatePrompt: string;
    transcription: string;
    relevantInfo?: string;
};
export type GenerateMarkdownDocumentResult = {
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
export type GenerateMarkdownDocumentStreamEvent = {
    type: 'chunk';
    text: string;
} | {
    type: 'done';
    markdown: string;
    meta: GenerateMarkdownDocumentResult['meta'];
};
@Injectable()
export class GenerateMarkdownDocumentUseCase {
    constructor(
    @Inject(CHAT_MODEL)
    private readonly chat: ChatModelPort, 
    @Inject(AI_MODELS)
    private readonly models: AiModelsPort) { }
    async *executeStream(input: GenerateMarkdownDocumentInput): AsyncGenerator<GenerateMarkdownDocumentStreamEvent> {
        const prompt = markdownDocumentGenerateV1.build({
            templatePrompt: input.templatePrompt,
            transcription: input.transcription,
            relevantInfo: input.relevantInfo,
        });
        const gen = this.chat.generateTextStream({
            system: prompt.system,
            user: prompt.user,
            model: this.models.getModel('MARKDOWN_DOCUMENT_GENERATE'),
            temperature: prompt.temperature,
            maxTokens: prompt.maxTokens,
            timeoutMs: this.models.getTimeoutMs(),
            thinkingBudget: prompt.thinkingBudget,
        });
        const chunks: string[] = [];
        let next = await gen.next();
        while (!next.done) {
            const text = next.value as string;
            if (text) {
                chunks.push(text);
                yield { type: 'chunk', text };
            }
            next = await gen.next();
        }
        const chatMeta = next.value as ChatRunMeta;
        const markdown = markdownDocumentGenerateV1.parse(chunks.join(''));
        yield {
            type: 'done',
            markdown,
            meta: {
                prompt: { id: prompt.ref.id, version: prompt.ref.version },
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
    async execute(input: GenerateMarkdownDocumentInput): Promise<GenerateMarkdownDocumentResult> {
        const prompt = markdownDocumentGenerateV1.build({
            templatePrompt: input.templatePrompt,
            transcription: input.transcription,
            relevantInfo: input.relevantInfo,
        });
        const result = await this.chat.generateText({
            system: prompt.system,
            user: prompt.user,
            model: this.models.getModel('MARKDOWN_DOCUMENT_GENERATE'),
            temperature: prompt.temperature,
            maxTokens: prompt.maxTokens,
            timeoutMs: this.models.getTimeoutMs(),
            thinkingBudget: prompt.thinkingBudget,
        });
        return {
            markdown: markdownDocumentGenerateV1.parse(result.text),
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
