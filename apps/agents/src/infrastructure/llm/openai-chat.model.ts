import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { ChatJsonOptions, ChatJsonResult, ChatModelPort, ChatRunMeta, ChatTextOptions, ChatTextResult, } from '../../application/ports/chat-model.port';
@Injectable()
export class OpenAiChatModel implements ChatModelPort {
    private readonly client: OpenAI | null;
    private readonly model: string;
    constructor(private readonly config: ConfigService) {
        const apiKey = this.config.get<string>('OPENAI_API_KEY');
        this.client = apiKey ? new OpenAI({ apiKey }) : null;
        this.model = this.config.get<string>('OPENAI_CHAT_MODEL') || 'gpt-4.1-mini';
    }
    async generateJson<T>(options: ChatJsonOptions): Promise<ChatJsonResult<T>> {
        if (!this.client) {
            throw new Error('OPENAI_API_KEY is not configured for agents chat model');
        }
        const model = options.model || this.model;
        const call = this.client.chat.completions.create({
            model,
            messages: [
                ...(options.system ? [{ role: 'system' as const, content: options.system }] : []),
                { role: 'user', content: options.user },
            ],
            response_format: { type: 'json_object' },
            temperature: options.temperature ?? 0.2,
            max_tokens: options.maxTokens ?? 1800,
        });
        const response = options.timeoutMs ? await withTimeout(call, options.timeoutMs) : await call;
        const raw = response.choices[0]?.message?.content || '';
        const json = JSON.parse(raw) as T;
        return {
            json,
            raw,
            meta: {
                provider: 'openai',
                model,
                usage: {
                    promptTokens: response.usage?.prompt_tokens ?? undefined,
                    outputTokens: response.usage?.completion_tokens ?? undefined,
                    totalTokens: response.usage?.total_tokens ?? undefined,
                    raw: response.usage ?? undefined,
                },
            },
        };
    }
    async *generateTextStream(options: ChatTextOptions): AsyncGenerator<string, ChatRunMeta> {
        if (!this.client) {
            throw new Error('OPENAI_API_KEY is not configured for agents chat model');
        }
        const model = options.model || this.model;
        const stream = await this.client.chat.completions.create({
            model,
            messages: [
                ...(options.system ? [{ role: 'system' as const, content: options.system }] : []),
                { role: 'user', content: options.user },
            ],
            temperature: options.temperature ?? 0.2,
            max_tokens: options.maxTokens ?? 1000,
            stream: true,
            stream_options: { include_usage: true },
        });
        let usage: any = undefined;
        for await (const chunk of stream) {
            const text = chunk.choices[0]?.delta?.content || '';
            if (text)
                yield text;
            if (chunk.usage)
                usage = chunk.usage;
        }
        return {
            provider: 'openai',
            model,
            usage: usage
                ? {
                    promptTokens: usage.prompt_tokens ?? undefined,
                    outputTokens: usage.completion_tokens ?? undefined,
                    totalTokens: usage.total_tokens ?? undefined,
                    raw: usage,
                }
                : undefined,
        };
    }
    async generateText(options: ChatTextOptions): Promise<ChatTextResult> {
        if (!this.client) {
            throw new Error('OPENAI_API_KEY is not configured for agents chat model');
        }
        const model = options.model || this.model;
        const call = this.client.chat.completions.create({
            model,
            messages: [
                ...(options.system ? [{ role: 'system' as const, content: options.system }] : []),
                { role: 'user', content: options.user },
            ],
            temperature: options.temperature ?? 0.2,
            max_tokens: options.maxTokens ?? 1000,
        });
        const response = options.timeoutMs ? await withTimeout(call, options.timeoutMs) : await call;
        const text = response.choices[0]?.message?.content || '';
        return {
            text,
            meta: {
                provider: 'openai',
                model,
                usage: {
                    promptTokens: response.usage?.prompt_tokens ?? undefined,
                    outputTokens: response.usage?.completion_tokens ?? undefined,
                    totalTokens: response.usage?.total_tokens ?? undefined,
                    raw: response.usage ?? undefined,
                },
            },
        };
    }
}
async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
    const ms = Math.max(1, Number(timeoutMs || 0));
    if (!Number.isFinite(ms))
        return promise;
    return await new Promise<T>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error(`OpenAI timeout after ${ms}ms`)), ms);
        promise
            .then((v) => {
            clearTimeout(timer);
            resolve(v);
        })
            .catch((err) => {
            clearTimeout(timer);
            reject(err);
        });
    });
}
