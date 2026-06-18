import { Inject, Injectable, Logger } from '@nestjs/common';
import type { TranscribeAudioResult as ModelTranscribeAudioResult, TranscriptionModelPort, } from '../ports/transcription-model.port';
import type { AiModelsPort } from '../ports/ai-models.port';
import { TRANSCRIPTION_MODEL } from '../tokens';
import { AI_MODELS } from '../tokens';
import { buildPlainTextTranscriptionPrompt, recoverTranscriptionFromMalformedResponse, transcriptionDiarizeResponseSchema, transcriptionDiarizeV1, type TranscriptionDiarizeOutput, } from '../prompt-core';
export interface TranscribeAudioInput {
    audioBase64: string;
    mimeType: string;
}
export interface TranscribeWithFileUriInput {
    fileUri: string;
    fileName: string;
    mimeType: string;
}
export interface TranscribeAudioResult {
    speechDetected: boolean;
    transcription: string;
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
export class TranscribeAudioUseCase {
    private readonly logger = new Logger(TranscribeAudioUseCase.name);
    constructor(
    @Inject(TRANSCRIPTION_MODEL)
    private readonly transcription: TranscriptionModelPort, 
    @Inject(AI_MODELS)
    private readonly models: AiModelsPort) { }
    async execute(input: TranscribeAudioInput): Promise<TranscribeAudioResult> {
        const prompt = transcriptionDiarizeV1.build({});
        const textFallbackPrompt = buildPlainTextTranscriptionPrompt();
        const model = this.models.getModel('TRANSCRIPTION');
        const timeoutMs = this.models.getTimeoutMs();
        const resolved = await this.resolveTranscriptionWithRecovery(() => this.transcription.transcribeAudio({
            audioBase64: input.audioBase64,
            mimeType: input.mimeType,
            prompt: prompt.user,
            model,
            temperature: 0,
            timeoutMs,
            responseMimeType: 'application/json',
            responseSchema: transcriptionDiarizeResponseSchema,
        }), () => this.transcription.transcribeAudio({
            audioBase64: input.audioBase64,
            mimeType: input.mimeType,
            prompt: textFallbackPrompt,
            model,
            temperature: 0,
            timeoutMs,
            responseMimeType: 'text/plain',
        }));
        return {
            speechDetected: resolved.output.speechDetected,
            transcription: resolved.output.transcript,
            meta: {
                prompt: { id: prompt.ref.id, version: prompt.ref.version },
                provider: resolved.meta.provider,
                model: resolved.meta.model,
                usage: resolved.meta.usage
                    ? {
                        promptTokens: resolved.meta.usage.promptTokens,
                        outputTokens: resolved.meta.usage.outputTokens,
                        totalTokens: resolved.meta.usage.totalTokens,
                        raw: resolved.meta.usage.raw,
                    }
                    : undefined,
            },
        };
    }
    async executeWithFileUri(input: TranscribeWithFileUriInput): Promise<TranscribeAudioResult> {
        const prompt = transcriptionDiarizeV1.build({});
        const textFallbackPrompt = buildPlainTextTranscriptionPrompt();
        const model = this.models.getModel('TRANSCRIPTION');
        const timeoutMs = this.models.getTimeoutMs();
        try {
            const resolved = await this.resolveTranscriptionWithRecovery(() => this.transcription.transcribeAudioWithFileUri({
                fileUri: input.fileUri,
                fileName: input.fileName,
                mimeType: input.mimeType,
                prompt: prompt.user,
                model,
                temperature: 0,
                timeoutMs,
                responseMimeType: 'application/json',
                responseSchema: transcriptionDiarizeResponseSchema,
                keepFileAfterUse: true,
            }), () => this.transcription.transcribeAudioWithFileUri({
                fileUri: input.fileUri,
                fileName: input.fileName,
                mimeType: input.mimeType,
                prompt: textFallbackPrompt,
                model,
                temperature: 0,
                timeoutMs,
                responseMimeType: 'text/plain',
                keepFileAfterUse: true,
            }));
            return {
                speechDetected: resolved.output.speechDetected,
                transcription: resolved.output.transcript,
                meta: {
                    prompt: { id: prompt.ref.id, version: prompt.ref.version },
                    provider: resolved.meta.provider,
                    model: resolved.meta.model,
                    usage: resolved.meta.usage
                        ? {
                            promptTokens: resolved.meta.usage.promptTokens,
                            outputTokens: resolved.meta.usage.outputTokens,
                            totalTokens: resolved.meta.usage.totalTokens,
                            raw: resolved.meta.usage.raw,
                        }
                        : undefined,
                },
            };
        }
        finally {
            try {
                await this.transcription.deleteFile(input.fileName);
            }
            catch (err: any) {
                this.logger.warn(`Failed to cleanup uploaded file ${input.fileName}: ${String(err?.message || err)}`);
            }
        }
    }
    private async resolveTranscriptionWithRecovery(runStructured: () => Promise<ModelTranscribeAudioResult>, runPlainTextFallback: () => Promise<ModelTranscribeAudioResult>): Promise<{
        output: TranscriptionDiarizeOutput;
        meta: ModelTranscribeAudioResult['meta'];
    }> {
        const maxStructuredAttempts = 2;
        let lastStructuredResult: ModelTranscribeAudioResult | null = null;
        let lastStructuredError: unknown = null;
        for (let attempt = 1; attempt <= maxStructuredAttempts; attempt++) {
            try {
                const result = await runStructured();
                lastStructuredResult = result;
                const parsed = transcriptionDiarizeV1.parse(result.text);
                return {
                    output: parsed,
                    meta: result.meta,
                };
            }
            catch (error: any) {
                lastStructuredError = error;
                const retriable = this.isRetriableStructuredError(error);
                this.logger.warn(`Invalid structured transcription output on attempt ${attempt}/${maxStructuredAttempts}: ${String(error?.message || error)}`);
                if (!retriable) {
                    break;
                }
            }
        }
        if (lastStructuredResult) {
            const recovered = recoverTranscriptionFromMalformedResponse(lastStructuredResult.text);
            if (recovered) {
                this.logger.warn('Recovered transcription from malformed structured output using safe extraction');
                return {
                    output: recovered,
                    meta: lastStructuredResult.meta,
                };
            }
        }
        try {
            const fallbackResult = await runPlainTextFallback();
            const transcript = this.normalizePlainTextFallback(fallbackResult.text);
            this.logger.warn('Using plain text fallback for transcription after structured output failures');
            return {
                output: {
                    speechDetected: Boolean(transcript),
                    transcript,
                },
                meta: fallbackResult.meta,
            };
        }
        catch (fallbackError) {
            if (lastStructuredError)
                throw lastStructuredError;
            throw fallbackError;
        }
    }
    private normalizePlainTextFallback(raw: string): string {
        const text = String(raw ?? '').trim();
        if (!text)
            return '';
        const fenced = text.match(/```(?:text|markdown|json)?\s*([\s\S]*?)```/i);
        const extracted = (fenced?.[1] ?? text).trim();
        const cleaned = extracted.replace(/^transcri(?:ç|c)(?:a|ã)o\s*:\s*/i, '').trim();
        if (cleaned.startsWith('{') || cleaned.startsWith('[')) {
            try {
                return transcriptionDiarizeV1.parse(cleaned).transcript;
            }
            catch {
                const recovered = recoverTranscriptionFromMalformedResponse(cleaned);
                if (recovered)
                    return recovered.transcript;
            }
        }
        return cleaned;
    }
    private isRetriableStructuredError(error: unknown): boolean {
        const message = String((error as any)?.message || error || '').toLowerCase();
        if (message.includes('400 bad request') || message.includes('invalid_argument')) {
            return false;
        }
        if (message.includes('response_schema') || message.includes('generation_config.response_schema')) {
            return false;
        }
        if (message.includes('unknown name') && message.includes('cannot find field')) {
            return false;
        }
        return true;
    }
}
