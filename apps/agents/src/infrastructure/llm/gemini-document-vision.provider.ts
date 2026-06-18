import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI } from '@google/genai';
import type { DocumentVisionPort, ProcessDocumentOptions, ProcessDocumentWithFileUriOptions, ProcessDocumentResult, } from '../../application/ports/document-vision.port';
import type { ChatUsage } from '../../application/ports/chat-model.port';
const MEDICAL_DOCUMENT_SYSTEM_PROMPT = `[prompt removed]`;
@Injectable()
export class GeminiDocumentVisionProvider implements DocumentVisionPort {
    private readonly logger = new Logger(GeminiDocumentVisionProvider.name);
    private readonly client: GoogleGenAI | null;
    private readonly defaultModel: string;
    private readonly apiKey: string | undefined;
    constructor(private readonly config: ConfigService) {
        this.apiKey = this.config.get<string>('GOOGLE_API_KEY');
        this.client = this.apiKey ? new GoogleGenAI({ apiKey: this.apiKey }) : null;
        this.defaultModel =
            this.config.get<string>('AI_DOCUMENT_VISION_MODEL') || 'gemini-2.5-flash-lite';
    }
    async processDocument(options: ProcessDocumentOptions): Promise<ProcessDocumentResult> {
        if (!this.client) {
            throw new Error('GOOGLE_API_KEY is not configured for Gemini document vision');
        }
        const model = options.model || this.defaultModel;
        const base64Data = options.fileBuffer.toString('base64');
        const abort = new AbortController();
        const timeoutMs = clampTimeout(options.timeoutMs);
        const timer = timeoutMs ? setTimeout(() => abort.abort(), timeoutMs) : null;
        try {
            const response = await this.client.models.generateContent({
                model,
                contents: [
                    { text: MEDICAL_DOCUMENT_SYSTEM_PROMPT },
                    { text: options.prompt },
                    {
                        inlineData: {
                            mimeType: options.mimeType,
                            data: base64Data,
                        },
                    },
                ],
                config: {
                    temperature: 0.2,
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
    async processDocumentWithFileUri(options: ProcessDocumentWithFileUriOptions): Promise<ProcessDocumentResult> {
        if (!this.client || !this.apiKey) {
            throw new Error('GOOGLE_API_KEY is not configured for Gemini document vision');
        }
        const model = options.model || this.defaultModel;
        const abort = new AbortController();
        const timeoutMs = clampTimeout(options.timeoutMs);
        const timer = timeoutMs ? setTimeout(() => abort.abort(), timeoutMs) : null;
        try {
            await this.waitForFileActive(options.fileName);
            const response = await this.client.models.generateContent({
                model,
                contents: [
                    { text: MEDICAL_DOCUMENT_SYSTEM_PROMPT },
                    { text: options.prompt },
                    {
                        fileData: {
                            fileUri: options.fileUri,
                            mimeType: options.mimeType,
                        },
                    },
                ],
                config: {
                    temperature: 0.2,
                    abortSignal: abort.signal,
                },
            });
            await this.deleteGoogleFile(options.fileName);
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
            await this.deleteGoogleFile(options.fileName);
            throw error;
        }
        finally {
            if (timer)
                clearTimeout(timer);
        }
    }
    private async waitForFileActive(fileName: string): Promise<void> {
        const maxAttempts = 30;
        let attempts = 0;
        let fileState = 'PROCESSING';
        while (fileState === 'PROCESSING' && attempts < maxAttempts) {
            const statusRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/${fileName}?key=${this.apiKey}`);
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
    }
    private async deleteGoogleFile(fileName: string): Promise<void> {
        if (!this.apiKey)
            return;
        try {
            const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/${fileName}?key=${this.apiKey}`, { method: 'DELETE' });
            if (!response.ok) {
                const errorText = await response.text();
                this.logger.warn(`Failed to delete temp document file ${fileName}: ${errorText}`);
            }
        }
        catch (error: any) {
            this.logger.warn(`Failed to delete temp document file ${fileName}: ${String(error?.message || error)}`);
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
        promptTokens: usageMetadata.promptTokenCount,
        outputTokens: usageMetadata.candidatesTokenCount,
        totalTokens: usageMetadata.totalTokenCount,
        raw: usageMetadata,
    };
}
function clampTimeout(ms: number | undefined): number | null {
    if (ms === undefined || ms === null)
        return 60000;
    if (ms <= 0)
        return null;
    return Math.min(ms, 300000);
}
