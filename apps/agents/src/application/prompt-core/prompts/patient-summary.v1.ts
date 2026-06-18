import type { PromptDefinition } from '../prompt-types';
export type PatientSummaryInput = {
    patientInfo: string;
    consultationsContext: string;
};
export type PatientSummaryOutput = string;
export const patientSummaryV1: PromptDefinition<PatientSummaryInput, PatientSummaryOutput> = {
    ref: { id: 'patient_summary', version: 1 },
    build(input) {
        const system = `[prompt removed]`;
        const user = `[prompt removed]`;
        return {
            ref: patientSummaryV1.ref,
            system,
            user,
            responseMimeType: 'text/plain',
            thinkingBudget: 4096,
            temperature: 0.2,
            maxTokens: 8000,
        };
    },
    parse(raw) {
        return stripMarkdownFences(raw as string);
    },
};
function stripMarkdownFences(input: string): string {
    const trimmed = String(input || '').trim();
    if (!trimmed)
        return '';
    if (!trimmed.startsWith('```'))
        return trimmed;
    const withoutOpen = trimmed.replace(/^```[a-zA-Z]*\s*\n?/, '');
    const withoutClose = withoutOpen.replace(/\n?```$/, '');
    return withoutClose.trim();
}
