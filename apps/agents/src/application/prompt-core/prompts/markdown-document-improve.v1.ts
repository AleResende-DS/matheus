import type { PromptDefinition } from '../prompt-types';
export type MarkdownDocumentImproveInput = {
    markdown: string;
    instructions?: string;
};
export const markdownDocumentImproveV1: PromptDefinition<MarkdownDocumentImproveInput, string> = {
    ref: { id: 'markdown_document_improve', version: 1 },
    build(input) {
        const system = `[prompt removed]`;
        const user = `[prompt removed]`;
        return {
            ref: markdownDocumentImproveV1.ref,
            system,
            user,
            responseMimeType: 'text/plain',
            temperature: 0.2,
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
