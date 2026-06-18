import type { PromptDefinition } from '../prompt-types';
export type TemplateFormatInput = {
    content: string;
};
export type TemplateFormatOutput = string;
export const templateFormatV1: PromptDefinition<TemplateFormatInput, TemplateFormatOutput> = {
    ref: { id: 'template_format', version: 1 },
    build(input) {
        const system = `[prompt removed]`;
        const user = `[prompt removed]`;
        return {
            ref: templateFormatV1.ref,
            system,
            user,
            responseMimeType: 'text/plain',
            thinkingBudget: 2000,
            temperature: 0.2,
            maxTokens: 4000,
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
