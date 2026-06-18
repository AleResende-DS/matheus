import type { ChatRunMeta } from './chat-model.port';
export interface ProcessDocumentOptions {
    fileBuffer: Buffer;
    mimeType: string;
    prompt: string;
    model?: string;
    timeoutMs?: number;
}
export interface ProcessDocumentWithFileUriOptions {
    fileUri: string;
    fileName: string;
    mimeType: string;
    prompt: string;
    model?: string;
    timeoutMs?: number;
}
export interface ProcessDocumentResult {
    text: string;
    meta: ChatRunMeta;
}
export interface DocumentVisionPort {
    processDocument(options: ProcessDocumentOptions): Promise<ProcessDocumentResult>;
    processDocumentWithFileUri(options: ProcessDocumentWithFileUriOptions): Promise<ProcessDocumentResult>;
}
