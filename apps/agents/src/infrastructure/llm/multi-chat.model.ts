import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { ChatJsonOptions, ChatJsonResult, ChatModelPort, ChatRunMeta, ChatTextOptions, ChatTextResult, } from '../../application/ports/chat-model.port';
import { OpenAiChatModel } from './openai-chat.model';
import { GeminiChatModel } from './gemini-chat.model';
@Injectable()
export class MultiChatModel implements ChatModelPort {
    private readonly retries: number;
    constructor(private readonly openai: OpenAiChatModel, private readonly gemini: GeminiChatModel, config: ConfigService) {
        const raw = config.get<string>('AI_RETRIES') || '0';
        const n = Number(raw);
        this.retries = Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
    }
    async generateJson<T>(options: ChatJsonOptions): Promise<ChatJsonResult<T>> {
        const provider = pickProvider(options.model);
        const fn = () => provider === 'gemini'
            ? this.gemini.generateJson<T>(options)
            : this.openai.generateJson<T>(options);
        return withRetries(fn, this.retries);
    }
    async generateText(options: ChatTextOptions): Promise<ChatTextResult> {
        const provider = pickProvider(options.model);
        const fn = () => provider === 'gemini'
            ? this.gemini.generateText(options)
            : this.openai.generateText(options);
        return withRetries(fn, this.retries);
    }
    async *generateTextStream(options: ChatTextOptions): AsyncGenerator<string, ChatRunMeta> {
        const provider = pickProvider(options.model);
        const gen = provider === 'gemini'
            ? this.gemini.generateTextStream(options)
            : this.openai.generateTextStream(options);
        let next = await gen.next();
        while (!next.done) {
            yield next.value as string;
            next = await gen.next();
        }
        return next.value as ChatRunMeta;
    }
}
function pickProvider(model?: string): 'openai' | 'gemini' {
    const m = String(model || '').trim().toLowerCase();
    if (!m)
        return 'openai';
    if (m.startsWith('gemini-'))
        return 'gemini';
    return 'openai';
}
async function withRetries<T>(fn: () => Promise<T>, retries: number): Promise<T> {
    const maxRetries = Number.isFinite(retries) && retries > 0 ? Math.floor(retries) : 0;
    const attempts = 1 + maxRetries;
    let lastError: any;
    for (let i = 0; i < attempts; i++) {
        try {
            return await fn();
        }
        catch (err: any) {
            lastError = err;
            if (i >= attempts - 1)
                break;
            if (!isRetryable(err))
                break;
            await sleep(150 * (i + 1));
        }
    }
    throw lastError;
}
function isRetryable(error: any): boolean {
    const name = String(error?.name || '').toLowerCase();
    const msg = String(error?.message || error || '').toLowerCase();
    if (name.includes('abort'))
        return true;
    if (msg.includes('timeout'))
        return true;
    if (msg.includes('timed out'))
        return true;
    if (msg.includes('econnreset'))
        return true;
    if (msg.includes('fetch failed'))
        return true;
    if (msg.includes('socket'))
        return true;
    if (msg.includes('network'))
        return true;
    return false;
}
function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
