import { assertRecord, parseJsonUnknown } from '../json';
import type { PromptDefinition } from '../prompt-types';
export type TranscriptionDiarizeInput = Record<string, never>;
export type TranscriptionDiarizeOutput = {
    speechDetected: boolean;
    transcript: string;
};
export const transcriptionDiarizeResponseSchema = {
    type: 'object',
    properties: {
        speech_detected: { type: 'boolean' },
        transcript: { type: 'string' },
    },
    required: ['speech_detected', 'transcript'],
} as const;
function normalizeTranscript(text: string): string {
    const normalized = String(text || '')
        .replace(/\r\n/g, '\n')
        .trim();
    const lines = normalized.split('\n');
    const deduped: string[] = [];
    for (const line of lines) {
        if (line !== deduped[deduped.length - 1]) {
            deduped.push(line);
        }
    }
    return deduped.join('\n');
}
function decodeJsonEscapedString(value: string): string {
    try {
        return JSON.parse(`"${value}"`);
    }
    catch {
        return value;
    }
}
function extractFirstRegexGroup(source: string, patterns: RegExp[]): string | null {
    for (const pattern of patterns) {
        const match = source.match(pattern);
        if (match?.[1])
            return match[1];
    }
    return null;
}
export function recoverTranscriptionFromMalformedResponse(raw: string): TranscriptionDiarizeOutput | null {
    const text = String(raw ?? '').trim();
    if (!text)
        return { speechDetected: false, transcript: '' };
    const speechMatch = text.match(/["']?speech_detected["']?\s*:\s*(true|false)/i);
    const explicitSpeech = speechMatch
        ? speechMatch[1].toLowerCase() === 'true'
        : null;
    const transcriptEscaped = extractFirstRegexGroup(text, [
        /["']?transcript["']?\s*:\s*"((?:\\.|[^"\\])*)"/is,
        /["']?(?:text|texto|transcription|conteudo|content)\w*["']?\s*:\s*"((?:\\.|[^"\\])*)"/is,
    ]);
    if (transcriptEscaped != null) {
        const transcript = normalizeTranscript(decodeJsonEscapedString(transcriptEscaped));
        if (!transcript && explicitSpeech === false) {
            return { speechDetected: false, transcript: '' };
        }
        return {
            speechDetected: explicitSpeech ?? Boolean(transcript),
            transcript,
        };
    }
    const transcriptRaw = extractFirstRegexGroup(text, [
        /["']?transcript["']?\s*:\s*([^,}\n]+)/i,
        /["']?(?:text|texto|transcription|conteudo|content)\w*["']?\s*:\s*([^,}\n]+)/i,
    ]);
    if (transcriptRaw != null) {
        const transcript = normalizeTranscript(transcriptRaw.replace(/^['"]|['"]$/g, ''));
        if (!transcript && explicitSpeech === false) {
            return { speechDetected: false, transcript: '' };
        }
        return {
            speechDetected: explicitSpeech ?? Boolean(transcript),
            transcript,
        };
    }
    if (explicitSpeech === false) {
        return { speechDetected: false, transcript: '' };
    }
    return null;
}
export function buildPlainTextTranscriptionPrompt(_input: TranscriptionDiarizeInput = {}): string {
    return `[prompt removed]`;
}
export const transcriptionDiarizeV1: PromptDefinition<TranscriptionDiarizeInput, TranscriptionDiarizeOutput> = {
    ref: { id: 'transcription_diarize', version: 1 },
    build(_input) {
        const user = `[prompt removed]`;
        return {
            ref: transcriptionDiarizeV1.ref,
            user,
            responseMimeType: 'application/json',
            temperature: 0,
            thinkingBudget: 6000,
        };
    },
    parse(raw) {
        const text = String(raw ?? '').trim();
        if (!text) {
            return { speechDetected: false, transcript: '' };
        }
        const value = parseJsonUnknown(text);
        assertRecord(value, 'Transcription response is not a JSON object');
        if (typeof value.speech_detected !== 'boolean') {
            throw new Error('Transcription response missing required boolean field: speech_detected');
        }
        if (typeof value.transcript !== 'string') {
            throw new Error('Transcription response missing required string field: transcript');
        }
        const transcript = normalizeTranscript(value.transcript);
        const speechDetected = value.speech_detected || Boolean(transcript);
        return {
            speechDetected,
            transcript: speechDetected ? transcript : '',
        };
    },
};
