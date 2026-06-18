import type { ChatRunMeta } from './chat-model.port';
export interface TranscribeAudioOptions {
    audioBase64: string;
    mimeType: string;
    prompt: string;
    system?: string;
    model?: string;
    temperature?: number;
    timeoutMs?: number;
    responseMimeType?: 'application/json' | 'text/plain';
    responseSchema?: unknown;
}
export interface TranscribeAudioWithFileUriOptions {
    fileUri: string;
    fileName: string;
    mimeType: string;
    prompt: string;
    system?: string;
    model?: string;
    temperature?: number;
    timeoutMs?: number;
    responseMimeType?: 'application/json' | 'text/plain';
    responseSchema?: unknown;
    keepFileAfterUse?: boolean;
}
export interface TranscribeAudioResult {
    text: string;
    meta: ChatRunMeta;
}
export interface TranscriptionModelPort {
    transcribeAudio(options: TranscribeAudioOptions): Promise<TranscribeAudioResult>;
    transcribeAudioWithFileUri(options: TranscribeAudioWithFileUriOptions): Promise<TranscribeAudioResult>;
    deleteFile(fileName: string): Promise<void>;
}
