import type { PromptDefinition } from '../prompt-types';
import type { ExamRequestData, ExamItem } from '@yourbrand/shared';
import { buildConsultationInput } from '../consultation-input';
import type { ConsultationInput } from '../consultation-input';
export type StructuredExamRequestGenerateInput = ConsultationInput;
const EXAM_REQUEST_SCHEMA = {
    type: 'OBJECT',
    properties: {
        reasoning: {
            type: 'STRING',
            description: 'Análise interna. Liste: 1) exames SOLICITADOS pelo médico, 2) medicamentos em uso que requerem monitoramento laboratorial, 3) exames de segurança/monitoramento que deveriam ser sugeridos e por quê.',
        },
        exams: {
            type: 'ARRAY',
            items: {
                type: 'OBJECT',
                properties: {
                    name: { type: 'STRING', description: 'Nome técnico do exame. Ex: "Hemograma completo", "TGO (AST)"' },
                    clinicalIndication: { type: 'STRING', description: 'Justificativa clínica para ESTE exame específico. Ex: "Monitoramento de toxicidade hepática por azatioprina"' },
                    suggested: { type: 'BOOLEAN', description: 'false = médico solicitou. true = sugestão da IA.' },
                    category: { type: 'STRING', description: 'Ex: "Bioquímica", "Hematologia", "Imagem"' },
                },
                required: ['name', 'clinicalIndication', 'suggested', 'category'],
            },
        },
        generalClinicalIndication: { type: 'STRING', description: 'Indicação clínica geral para o pedido como um todo. 2-3 frases.' },
        diagnosticHypothesis: { type: 'STRING', description: 'Hipótese diagnóstica principal. Ex: "Doença de Crohn em atividade (surto)"' },
    },
    required: ['reasoning', 'exams'],
};
export const structuredExamRequestGenerateV1: PromptDefinition<StructuredExamRequestGenerateInput, ExamRequestData> = {
    ref: { id: 'structured_exam_request_generate', version: 1 },
    build(input) {
        const consultationBlock = buildConsultationInput(input);
        const system = `[prompt removed]`;
        const user = `[prompt removed]`;
        return {
            ref: structuredExamRequestGenerateV1.ref,
            system,
            user,
            responseMimeType: 'application/json',
            responseSchema: EXAM_REQUEST_SCHEMA,
            temperature: 0.2,
            maxTokens: 8000,
        };
    },
    parse(raw) {
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        const exams: ExamItem[] = (parsed.exams || []).map((e: Record<string, unknown>) => ({
            name: String(e.name || ''),
            clinicalIndication: String(e.clinicalIndication || ''),
            suggested: e.suggested === true,
            category: e.category ? String(e.category) : 'Outros',
        }));
        return {
            exams,
            generalClinicalIndication: parsed.generalClinicalIndication ? String(parsed.generalClinicalIndication) : undefined,
            diagnosticHypothesis: parsed.diagnosticHypothesis ? String(parsed.diagnosticHypothesis) : undefined,
        };
    },
};
