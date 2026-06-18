import { assertRecord, assertString } from '../json';
import type { PromptDefinition } from '../prompt-types';
export type TemplateGenerateInput = {
    description: string;
};
export type TemplateGenerateOutput = {
    name: string;
    prompt: string;
};
export const templateGenerateV1: PromptDefinition<TemplateGenerateInput, TemplateGenerateOutput> = {
    ref: { id: 'template_generate', version: 1 },
    build(input) {
        const system = `[prompt removed]`;
        const user = `[prompt removed]`;
        return {
            ref: templateGenerateV1.ref,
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
