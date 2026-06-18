import { assertRecord, assertString } from '../json';
import type { PromptDefinition } from '../prompt-types';
export type TemplateRefineInput = {
    currentName: string;
    currentPrompt: string;
    instruction: string;
};
export type TemplateRefineOutput = {
    name: string;
    prompt: string;
};
export const templateRefineV1: PromptDefinition<TemplateRefineInput, TemplateRefineOutput> = {
    ref: { id: 'template_refine', version: 1 },
    build(input) {
        const system = `[prompt removed]`;
        const user = `[prompt removed]`;
        return {
            ref: templateRefineV1.ref,
            system,
            user,
            responseMimeType: 'application/json',
            thinkingBudget: 4000,
            temperature: 0.3,
            maxTokens: 4000,
        };
    },
    parse(raw) {
        const value = raw;
        assertRecord(value, 'Resposta inválida (esperado objeto JSON)');
        const name = value.name;
        const prompt = value.prompt;
        assertString(name, 'Resposta inválida: name deve ser string');
        assertString(prompt, 'Resposta inválida: prompt deve ser string');
        const trimmedName = name.trim().substring(0, 25);
        return {
            name: trimmedName,
            prompt: prompt.trim(),
        };
    },
};
