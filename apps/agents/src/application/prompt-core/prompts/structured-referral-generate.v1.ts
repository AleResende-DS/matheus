import type { PromptDefinition } from '../prompt-types';
import type { ReferralData, ReferralItem } from '@yourbrand/shared';
import { buildConsultationInput } from '../consultation-input';
import type { ConsultationInput } from '../consultation-input';
export type StructuredReferralGenerateInput = ConsultationInput;
const REFERRAL_SCHEMA = {
    type: 'OBJECT',
    properties: {
        reasoning: {
            type: 'STRING',
            description: 'Análise interna. Liste: 1) especialidades mencionadas pelo médico, 2) para cada especialidade: qual problema é relevante, quais dados clínicos incluir, o que o médico quer que o especialista avalie.',
        },
        referrals: {
            type: 'ARRAY',
            items: {
                type: 'OBJECT',
                properties: {
                    destinationSpecialty: { type: 'STRING', description: 'Especialidade de destino. Ex: "Gastroenterologia", "Oftalmologia"' },
                    diagnosticHypothesis: { type: 'STRING', description: 'Hipótese diagnóstica relevante para ESTA especialidade. Ex: "Retinopatia diabética"' },
                    clinicalHistory: { type: 'STRING', description: 'Resumo clínico de 2-4 frases focado no problema relevante para ESTA especialidade. Não copiar a consulta inteira.' },
                    requestedEvaluation: { type: 'STRING', description: 'O que o médico solicita ao especialista. Ex: "Avaliar necessidade de fotocoagulação retiniana"' },
                    observations: { type: 'STRING', description: 'Informações adicionais relevantes para o especialista. Vazio se não houver.' },
                },
                required: ['destinationSpecialty', 'diagnosticHypothesis', 'clinicalHistory', 'requestedEvaluation'],
            },
        },
    },
    required: ['reasoning', 'referrals'],
};
export const structuredReferralGenerateV1: PromptDefinition<StructuredReferralGenerateInput, ReferralData> = {
    ref: { id: 'structured_referral_generate', version: 1 },
    build(input) {
        const consultationBlock = buildConsultationInput(input);
        const system = `[prompt removed]`;
        const user = `[prompt removed]`;
        return {
            ref: structuredReferralGenerateV1.ref,
            system,
            user,
            responseMimeType: 'application/json',
            responseSchema: REFERRAL_SCHEMA,
            temperature: 0.2,
            maxTokens: 8000,
        };
    },
    parse(raw) {
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        const referrals: ReferralItem[] = (parsed.referrals || []).map((r: Record<string, unknown>) => ({
            destinationSpecialty: String(r.destinationSpecialty || ''),
            diagnosticHypothesis: String(r.diagnosticHypothesis || ''),
            clinicalSummary: String(r.clinicalHistory || ''),
            referralReason: String(r.requestedEvaluation || ''),
            questionToSpecialist: r.observations ? String(r.observations) : undefined,
        }));
        return { referrals };
    },
};
