import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { streamText, stepCountIs } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import type { GoogleLanguageModelOptions } from '@ai-sdk/google';
import { RetrieveLeafletChunksUseCase } from './retrieve-leaflet-chunks.usecase';
import { createSearchMedicationsTool } from '../tools/search-medications.tool';
import { createMedicalCalculatorTool } from '../tools/medical-calculator.tool';
import { createGenerateDocumentTool } from '../tools/generate-document.tool';
import { createWebSearchTool } from '../tools/web-search.tool';
interface ChatCompletionInput {
    consultationId: string;
    userId: string;
    message: string;
    history: Array<{
        role: string;
        content: string;
    }>;
    context: {
        consultationContext: string;
        relevantInfo: string | null;
        documentAlerts: unknown;
        documents: Array<{
            type: string;
            markdown: string;
        }>;
    };
}
export type ChatStreamEvent = {
    type: 'tool_status';
    tool: string;
    label: string;
} | {
    type: 'chunk';
    content: string;
} | {
    type: 'done';
    content: string;
    meta: Record<string, unknown>;
} | {
    type: 'error';
    error: string;
};
@Injectable()
export class ChatCompletionUseCase {
    private readonly logger = new Logger(ChatCompletionUseCase.name);
    constructor(private readonly config: ConfigService, private readonly retrieveLeaflets: RetrieveLeafletChunksUseCase) { }
    async *execute(input: ChatCompletionInput): AsyncGenerator<ChatStreamEvent> {
        const google = createGoogleGenerativeAI({
            apiKey: this.config.get<string>('GOOGLE_API_KEY'),
        });
        const modelId = this.config.get<string>('CHAT_MODEL') || 'gemini-2.5-flash-lite';
        const model = google(modelId);
        const systemPrompt = this.buildSystemPrompt(input.context);
        const messages = input.history.map((m) => ({
            role: m.role as 'user' | 'assistant',
            content: m.content,
        }));
        const apiBaseUrl = this.config.get<string>('API_BASE_URL') || 'http://localhost:3333';
        const googleApiKey = this.config.get<string>('GOOGLE_API_KEY');
        const toolMap = {
            webSearch: createWebSearchTool(googleApiKey, modelId),
        };
        const toolLabels: Record<string, string> = {
            webSearch: 'Pesquisando na web',
        };
        try {
            const result = streamText({
                model,
                system: systemPrompt,
                messages,
                tools: toolMap,
                stopWhen: stepCountIs(5),
                providerOptions: {
                    google: {
                        thinkingConfig: {
                            thinkingBudget: 2048,
                        },
                    } satisfies GoogleLanguageModelOptions,
                },
            });
            let fullContent = '';
            const currentToolCalls: string[] = [];
            for await (const part of result.fullStream) {
                if (part.type === 'tool-call') {
                    const label = toolLabels[part.toolName] || part.toolName;
                    yield { type: 'tool_status', tool: part.toolName, label: `${label}...` };
                    currentToolCalls.push(part.toolName);
                }
                if (part.type === 'text-delta') {
                    fullContent += part.text;
                    yield { type: 'chunk', content: part.text };
                }
            }
            const usage = await result.usage;
            yield {
                type: 'done',
                content: fullContent,
                meta: {
                    provider: 'gemini',
                    model: modelId,
                    usage: usage
                        ? {
                            promptTokens: usage.inputTokens,
                            outputTokens: usage.outputTokens,
                            totalTokens: usage.totalTokens,
                        }
                        : undefined,
                    toolsUsed: currentToolCalls,
                },
            };
        }
        catch (err: unknown) {
            this.logger.error('Chat completion failed', err instanceof Error ? err.stack : err);
            yield {
                type: 'error',
                error: err instanceof Error ? err.message : 'Erro interno do agente',
            };
        }
    }
    private buildSystemPrompt(context: ChatCompletionInput['context']): string {
        const relevantStr = context.relevantInfo
            ? `\n<relevantInfo>\n${context.relevantInfo}\n</relevantInfo>`
            : '';
        const alertsStr = context.documentAlerts
            ? `\n<alerts>\n${JSON.stringify(context.documentAlerts, null, 2)}\n</alerts>`
            : '';
        const docsStr = context.documents.length > 0
            ? `\n<documents>\n${context.documents.map((d) => `[${d.type}]\n${d.markdown.slice(0, 500)}`).join('\n\n')}\n</documents>`
            : '';
        return `[prompt removed]`;
    }
}
