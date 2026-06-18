import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI } from '@google/genai';
import type { ChatJsonOptions, ChatJsonResult, ChatModelPort, ChatRunMeta, ChatTextOptions, ChatTextResult, ChatUsage, } from '../../application/ports/chat-model.port';
@Injectable()
export class GeminiChatModel implements ChatModelPort {
    private readonly client: GoogleGenAI | null;
    private readonly defaultModel: string;
    constructor(private readonly config: ConfigService) {
        const apiKey = this.config.get<string>('GOOGLE_API_KEY');
        this.client = apiKey ? new GoogleGenAI({ apiKey }) : null;
        this.defaultModel = this.config.get<string>('CHAT_MODEL') || 'gemini-2.5-flash-lite';
    }
    async generateJson<T>(options: ChatJsonOptions): Promise<ChatJsonResult<T>> {
        if (!this.client) {
            throw new Error('GOOGLE_API_KEY is not configured for Gemini chat model');
        }
        const model = options.model || this.defaultModel;
        const abort = new AbortController();
        const timeoutMs = clampTimeout(options.timeoutMs);
        const timer = timeoutMs ? setTimeout(() => abort.abort(), timeoutMs) : null;
        try {
            const response = await this.client.models.generateContent({
                model,
                contents: options.user,
                config: {
                    systemInstruction: options.system ? { text: options.system } : undefined,
                    temperature: options.temperature ?? 0.2,
                    maxOutputTokens: options.maxTokens ?? 65535,
                    responseMimeType: options.responseMimeType || 'application/json',
                    responseSchema: options.responseSchema as any,
                    abortSignal: abort.signal,
                    ...(options.thinkingBudget && {
                        thinkingConfig: {
                            thinkingBudget: options.thinkingBudget,
                        },
                    }),
                },
            });
            const raw = response.text || '';
            const jsonText = extractJsonText(raw);
            let json: T;
            try {
                json = JSON.parse(jsonText) as T;
            }
            catch (parseErr) {
                console.error('[GeminiChat] JSON parse failed. Full raw response:', raw);
                throw parseErr;
            }
            return {
                json,
                raw,
                meta: {
                    provider: 'gemini',
                    model,
                    usage: mapUsage(response.usageMetadata),
                },
            };
        }
        finally {
            if (timer)
                clearTimeout(timer);
        }
    }
    async *generateTextStream(options: ChatTextOptions): AsyncGenerator<string, ChatRunMeta> {
        if (!this.client) {
            throw new Error('GOOGLE_API_KEY is not configured for Gemini chat model');
        }
        const model = options.model || this.defaultModel;
        const abort = new AbortController();
        const timeoutMs = clampTimeout(options.timeoutMs);
        const timer = timeoutMs ? setTimeout(() => abort.abort(), timeoutMs) : null;
        try {
            const stream = await this.client.models.generateContentStream({
                model,
                contents: options.user,
                config: {
                    systemInstruction: options.system ? { text: options.system } : undefined,
                    temperature: options.temperature ?? 0.2,
                    maxOutputTokens: options.maxTokens ?? 65535,
                    abortSignal: abort.signal,
                    ...(options.thinkingBudget && {
                        thinkingConfig: {
                            thinkingBudget: options.thinkingBudget,
                        },
                    }),
                },
            });
            let lastUsageMetadata: any = undefined;
            for await (const chunk of stream) {
                if (chunk.usageMetadata)
                    lastUsageMetadata = chunk.usageMetadata;
                const text = chunk.text || '';
                if (text)
                    yield text;
            }
            return {
                provider: 'gemini',
                model,
                usage: mapUsage(lastUsageMetadata),
            };
        }
        finally {
            if (timer)
                clearTimeout(timer);
        }
    }
    async generateText(options: ChatTextOptions): Promise<ChatTextResult> {
        if (!this.client) {
            throw new Error('GOOGLE_API_KEY is not configured for Gemini chat model');
        }
        const model = options.model || this.defaultModel;
        const abort = new AbortController();
        const timeoutMs = clampTimeout(options.timeoutMs);
        const timer = timeoutMs ? setTimeout(() => abort.abort(), timeoutMs) : null;
        try {
            const response = await this.client.models.generateContent({
                model,
                contents: options.user,
                config: {
                    systemInstruction: options.system ? { text: options.system } : undefined,
                    temperature: options.temperature ?? 0.2,
                    maxOutputTokens: options.maxTokens ?? 65535,
                    abortSignal: abort.signal,
                    ...(options.thinkingBudget && {
                        thinkingConfig: {
                            thinkingBudget: options.thinkingBudget,
                        },
                    }),
                },
            });
            return {
                text: response.text || '',
                meta: {
                    provider: 'gemini',
                    model,
                    usage: mapUsage(response.usageMetadata),
                },
            };
        }
        finally {
            if (timer)
                clearTimeout(timer);
        }
    }
}
function mapUsage(usageMetadata: any): ChatUsage | undefined {
    if (!usageMetadata)
        return undefined;
    return {
        promptTokens: usageMetadata.promptTokenCount ?? undefined,
        outputTokens: usageMetadata.candidatesTokenCount ?? undefined,
        totalTokens: usageMetadata.totalTokenCount ?? undefined,
        raw: usageMetadata,
    };
}
function extractJsonText(raw: string): string {
    const text = String(raw ?? '').trim();
    if (!text)
        return '';
    const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
    return fenced?.[1] ? fenced[1].trim() : text;
}
function clampTimeout(timeoutMs?: number): number | null {
    if (timeoutMs == null)
        return null;
    const ms = Number(timeoutMs);
    if (!Number.isFinite(ms) || ms <= 0)
        return null;
    return ms;
}
