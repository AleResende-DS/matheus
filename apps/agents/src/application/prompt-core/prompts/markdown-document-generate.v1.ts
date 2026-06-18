import type { PromptDefinition } from '../prompt-types';
import { buildConsultationInput } from '../consultation-input';
import type { ConsultationInput } from '../consultation-input';
export type MarkdownDocumentGenerateInput = ConsultationInput & {
    templatePrompt: string;
};
export const markdownDocumentGenerateV1: PromptDefinition<MarkdownDocumentGenerateInput, string> = {
    ref: { id: 'markdown_document_generate', version: 1 },
    build(input) {
        const system = [
            `[prompt removed]`,
            input.templatePrompt?.trim() ? `Template:\n${input.templatePrompt.trim()}` : null,
        ]
            .filter(Boolean)
            .join('\n\n');
        const user = `[prompt removed]`;
        return {
            ref: markdownDocumentGenerateV1.ref,
            system,
            user,
            responseMimeType: 'text/plain',
            thinkingBudget: 6000,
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
