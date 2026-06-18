import { Injectable, Inject } from '@nestjs/common';
import { DOCUMENT_VISION } from '../tokens';
import type { DocumentVisionPort } from '../ports/document-vision.port';
export interface ProcessRelevantFileInput {
    fileBuffer: Buffer;
    fileName: string;
    mimeType: string;
}
export interface ProcessRelevantFileWithFileUriInput {
    fileUri: string;
    googleFileName: string;
    fileName: string;
    mimeType: string;
}
export interface ProcessRelevantFileOutput {
    extractedText: string;
    meta: {
        provider: string;
        model: string;
        usage?: {
            promptTokens?: number;
            outputTokens?: number;
            totalTokens?: number;
        };
    };
}
@Injectable()
export class ProcessRelevantFileUseCase {
    constructor(
    @Inject(DOCUMENT_VISION)
    private readonly documentVision: DocumentVisionPort) { }
    async execute(input: ProcessRelevantFileInput): Promise<ProcessRelevantFileOutput> {
        const userPrompt = buildPrompt(input.fileName);
        const result = await this.documentVision.processDocument({
            fileBuffer: input.fileBuffer,
            mimeType: input.mimeType,
            prompt: userPrompt,
            timeoutMs: 60000,
        });
        return {
            extractedText: result.text,
            meta: {
                provider: result.meta.provider,
                model: result.meta.model,
                usage: result.meta.usage,
            },
        };
    }
    async executeWithFileUri(input: ProcessRelevantFileWithFileUriInput): Promise<ProcessRelevantFileOutput> {
        const userPrompt = buildPrompt(input.fileName);
        const result = await this.documentVision.processDocumentWithFileUri({
            fileUri: input.fileUri,
            fileName: input.googleFileName,
            mimeType: input.mimeType,
            prompt: userPrompt,
            timeoutMs: 60000,
        });
        return {
            extractedText: result.text,
            meta: {
                provider: result.meta.provider,
                model: result.meta.model,
                usage: result.meta.usage,
            },
        };
    }
}
function buildPrompt(fileName: string): string {
    return `[prompt removed]`;
}
