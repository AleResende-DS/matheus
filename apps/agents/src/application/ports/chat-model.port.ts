export interface ChatJsonOptions {
    system?: string;
    user: string;
    model?: string;
    temperature?: number;
    maxTokens?: number;
    responseMimeType?: 'application/json' | 'text/plain';
    responseSchema?: unknown;
    timeoutMs?: number;
    thinkingBudget?: number;
}
export interface ChatTextOptions {
    system?: string;
    user: string;
    model?: string;
    temperature?: number;
    maxTokens?: number;
    timeoutMs?: number;
    thinkingBudget?: number;
    responseMimeType?: 'application/json' | 'text/plain';
}
export type ChatProvider = 'openai' | 'gemini';
export interface ChatUsage {
    promptTokens?: number;
    outputTokens?: number;
    totalTokens?: number;
    raw?: unknown;
}
export interface ChatRunMeta {
    provider: ChatProvider;
    model: string;
    usage?: ChatUsage;
}
export interface ChatJsonResult<T> {
    json: T;
    raw: string;
    meta: ChatRunMeta;
}
export interface ChatTextResult {
    text: string;
    meta: ChatRunMeta;
}
export interface ChatModelPort {
    generateJson<T>(options: ChatJsonOptions): Promise<ChatJsonResult<T>>;
    generateText(options: ChatTextOptions): Promise<ChatTextResult>;
    generateTextStream(options: ChatTextOptions): AsyncGenerator<string, ChatRunMeta>;
}
