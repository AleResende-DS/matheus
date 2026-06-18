import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI } from '@google/genai';
import type { ChatUsage } from '../../application/ports/chat-model.port';
import type { TranscribeAudioOptions, TranscribeAudioWithFileUriOptions, TranscribeAudioResult, TranscriptionModelPort, } from '../../application/ports/transcription-model.port';
@Injectable()
export class GeminiTranscriptionModel implements TranscriptionModelPort {
    private readonly logger = new Logger(GeminiTranscriptionModel.name);
    private readonly client: GoogleGenAI | null;
    private readonly defaultModel: string;
    private readonly apiKey: string | undefined;
    constructor(private readonly config: ConfigService) {
        this.apiKey = this.config.get<string>('GOOGLE_API_KEY');
        this.client = this.apiKey ? new GoogleGenAI({ apiKey: this.apiKey }) : null;
        this.defaultModel = this.config.get<string>('AI_TRANSCRIPTION_MODEL') || 'gemini-2.5-flash-lite';
    }
    async transcribeAudio(options: TranscribeAudioOptions): Promise<TranscribeAudioResult> {
        if (!this.client) {
            throw new Error('GOOGLE_API_KEY is not configured for Gemini transcription');
        }
        const model = options.model || this.defaultModel;
        const abort = new AbortController();
        const timeoutMs = clampTimeout(options.timeoutMs);
        const timer = timeoutMs ? setTimeout(() => abort.abort(), timeoutMs) : null;
        try {
            const responseMimeType = options.responseMimeType || 'application/json';
            const response = await this.client.models.generateContent({
                model,
                contents: [
                    ...(options.system ? [{ text: options.system }] : []),
                    { text: options.prompt },
                    {
                        inlineData: {
                            mimeType: options.mimeType,
                            data: options.audioBase64,
                        },
                    },
                ],
                config: {
                    temperature: options.temperature ?? 0,
                    responseMimeType,
                    responseSchema: responseMimeType === 'application/json' ? (options.responseSchema as any) : undefined,
                    abortSignal: abort.signal,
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
    async transcribeAudioWithFileUri(options: TranscribeAudioWithFileUriOptions): Promise<TranscribeAudioResult> {
        if (!this.client || !this.apiKey) {
            throw new Error('GOOGLE_API_KEY is not configured for Gemini transcription');
        }
        const model = options.model || this.defaultModel;
        const abort = new AbortController();
        const timeoutMs = clampTimeout(options.timeoutMs);
        const timer = timeoutMs ? setTimeout(() => abort.abort(), timeoutMs) : null;
        try {
            let fileState = 'PROCESSING';
            let attempts = 0;
            const maxAttempts = 30;
            while (fileState === 'PROCESSING' && attempts < maxAttempts) {
                const statusRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/${options.fileName}?key=${this.apiKey}`);
                if (!statusRes.ok) {
                    const errorText = await statusRes.text();
                    throw new Error(`Failed to check file status: ${errorText}`);
                }
                const status = await statusRes.json();
                fileState = status.state;
                if (fileState === 'PROCESSING') {
                    await sleep(1000);
                    attempts++;
                }
            }
            if (fileState !== 'ACTIVE') {
                throw new Error(`File not ready after ${attempts} attempts: ${fileState}`);
            }
            this.logger.log(`File ${options.fileName} is ACTIVE, starting transcription`);
            const responseMimeType = options.responseMimeType || 'application/json';
            const response = await this.client.models.generateContent({
                model,
                contents: [
                    ...(options.system ? [{ text: options.system }] : []),
                    { text: options.prompt },
                    {
                        fileData: {
                            fileUri: options.fileUri,
                            mimeType: options.mimeType,
                        },
                    },
                ],
                config: {
                    temperature: options.temperature ?? 0,
                    responseMimeType,
                    responseSchema: responseMimeType === 'application/json' ? (options.responseSchema as any) : undefined,
                    abortSignal: abort.signal,
                },
            });
            if (!options.keepFileAfterUse) {
                await this.deleteGoogleFile(options.fileName);
            }
            return {
                text: response.text || '',
                meta: {
                    provider: 'gemini',
                    model,
                    usage: mapUsage(response.usageMetadata),
                },
            };
        }
        catch (error) {
            if (!options.keepFileAfterUse) {
                await this.deleteGoogleFile(options.fileName);
            }
            throw error;
        }
        finally {
            if (timer)
                clearTimeout(timer);
        }
    }
    async deleteFile(fileName: string): Promise<void> {
        await this.deleteGoogleFile(fileName);
    }
    private async deleteGoogleFile(fileName: string): Promise<void> {
        if (!this.apiKey)
            return;
        try {
            const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/${fileName}?key=${this.apiKey}`, { method: 'DELETE' });
            if (response.ok) {
                this.logger.log(`Deleted temp file: ${fileName}`);
            }
            else {
                const errorText = await response.text();
                this.logger.warn(`Failed to delete temp file ${fileName}: ${errorText}`);
            }
        }
        catch (e: any) {
            this.logger.warn(`Failed to delete temp file ${fileName}: ${e?.message || e}`);
        }
    }
}
function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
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
function clampTimeout(timeoutMs?: number): number | null {
    if (timeoutMs == null)
        return null;
    const ms = Number(timeoutMs);
    if (!Number.isFinite(ms) || ms <= 0)
        return null;
    return ms;
}
