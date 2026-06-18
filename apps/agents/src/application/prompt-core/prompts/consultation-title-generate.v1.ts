import type { PromptDefinition } from '../prompt-types';
export type ConsultationTitleGenerateInput = {
    transcription: string;
};
export const consultationTitleGenerateV1: PromptDefinition<ConsultationTitleGenerateInput, string> = {
    ref: { id: 'consultation_title_generate', version: 1 },
    build(input) {
        const system = `[prompt removed]`;
        const user = `[prompt removed]`;
        return {
            ref: consultationTitleGenerateV1.ref,
            system,
            user,
            responseMimeType: 'text/plain',
            temperature: 0.3,
        };
    },
    parse(raw) {
        const cleaned = String(raw || '').trim().replace(/^["']|["']$/g, '');
        if (cleaned.toUpperCase() === 'SKIP')
            return '';
        return cleaned;
    },
};
