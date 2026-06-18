import type { PromptDefinition } from '../prompt-types';
import type { CertificateData } from '@yourbrand/shared';
import { buildConsultationInput } from '../consultation-input';
import type { ConsultationInput } from '../consultation-input';
export type StructuredCertificateGenerateInput = ConsultationInput;
const CERTIFICATE_SCHEMA = {
    type: 'OBJECT',
    properties: {
        days: { type: 'INTEGER', description: 'Número de dias de afastamento. Ex: 1, 3, 7' },
        icdCode: { type: 'STRING', description: 'Código CID-10. Ex: "K50", "J06.9". Vazio se não mencionado.' },
        icdDescription: { type: 'STRING', description: 'Descrição do CID-10. Ex: "Doença de Crohn". Vazio se não mencionado.' },
    },
    required: ['days'],
};
export const structuredCertificateGenerateV1: PromptDefinition<StructuredCertificateGenerateInput, CertificateData> = {
    ref: { id: 'structured_certificate_generate', version: 1 },
    build(input) {
        const consultationBlock = buildConsultationInput(input);
        const system = `[prompt removed]`;
        const user = `[prompt removed]`;
        return {
            ref: structuredCertificateGenerateV1.ref,
            system,
            user,
            responseMimeType: 'application/json',
            responseSchema: CERTIFICATE_SCHEMA,
            temperature: 0.2,
            maxTokens: 2000,
        };
    },
    parse(raw) {
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        return {
            days: Number(parsed.days) || 1,
            icdCode: parsed.icdCode ? String(parsed.icdCode) : undefined,
            icdDescription: parsed.icdDescription ? String(parsed.icdDescription) : undefined,
            includeIcd: true,
        };
    },
};
