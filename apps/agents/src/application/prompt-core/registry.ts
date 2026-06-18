import type { PromptDefinition, PromptId, PromptVersion } from './prompt-types';
import { patientSummaryV1 } from './prompts/patient-summary.v1';
import { transcriptionDiarizeV1 } from './prompts/transcription-diarize.v1';
import { markdownDocumentGenerateV1 } from './prompts/markdown-document-generate.v1';
import { markdownDocumentImproveV1 } from './prompts/markdown-document-improve.v1';
import { patientDataUpdateV1 } from './prompts/patient-data-update.v1';
type AnyPrompt = PromptDefinition<any, any>;
const registry = new Map<string, AnyPrompt>([
    [key(patientSummaryV1.ref.id, patientSummaryV1.ref.version), patientSummaryV1],
    [key(transcriptionDiarizeV1.ref.id, transcriptionDiarizeV1.ref.version), transcriptionDiarizeV1],
    [key(markdownDocumentGenerateV1.ref.id, markdownDocumentGenerateV1.ref.version), markdownDocumentGenerateV1],
    [key(markdownDocumentImproveV1.ref.id, markdownDocumentImproveV1.ref.version), markdownDocumentImproveV1],
    [key(patientDataUpdateV1.ref.id, patientDataUpdateV1.ref.version), patientDataUpdateV1],
]);
export function getPrompt<TInput, TOutput>(id: PromptId, version: PromptVersion): PromptDefinition<TInput, TOutput> {
    const found = registry.get(key(id, version));
    if (!found) {
        throw new Error(`Prompt not found: ${id}.v${version}`);
    }
    return found as PromptDefinition<TInput, TOutput>;
}
function key(id: PromptId, version: PromptVersion): string {
    return `${id}.v${version}`;
}
