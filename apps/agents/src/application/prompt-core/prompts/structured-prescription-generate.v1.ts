import type { PromptDefinition } from '../prompt-types';
import type { PrescriptionData, PrescriptionMedication, MedicationClassification, MedicationRoute } from '@yourbrand/shared';
import { buildConsultationInput } from '../consultation-input';
import type { ConsultationInput } from '../consultation-input';
export type StructuredPrescriptionGenerateInput = ConsultationInput;
const PRESCRIPTION_SCHEMA = {
    type: 'OBJECT',
    properties: {
        reasoning: {
            type: 'STRING',
            description: 'Análise interna ANTES de gerar a receita. Liste: 1) medicamentos PRESCRITOS (com dose), 2) medicamentos EXCLUÍDOS e motivo (suspenso/contraindicado/apenas mencionado), 3) itens que NÃO vão nas observações (exames, suspensões, notas clínicas).',
        },
        medications: {
            type: 'ARRAY',
            items: {
                type: 'OBJECT',
                properties: {
                    pharmacologicalName: { type: 'STRING', description: 'Nome farmacológico em português. Ex: "Amoxicilina"' },
                    commercialName: { type: 'STRING', description: 'Nome comercial se mencionado. Ex: "Amoxil"' },
                    pharmaceuticalForm: { type: 'STRING', description: 'Ex: "Comprimido", "Cápsula", "Pomada"' },
                    dose: { type: 'STRING', description: 'Concentração com unidade. Ex: "500mg", "2000 UI". Nunca texto vago.' },
                    dosage: { type: 'STRING', description: 'Como e quando tomar. Ex: "1 comprimido de 8 em 8 horas"' },
                    route: { type: 'STRING', enum: ['oral', 'topical', 'injectable', 'inhaled', 'nasal', 'ophthalmic', 'otic', 'rectal', 'vaginal', 'sublingual', 'transdermal', 'subcutaneous', 'intramuscular', 'intravenous'] },
                    duration: { type: 'STRING', description: 'Ex: "7 dias", "uso contínuo". Vazio se não mencionado.' },
                    observations: { type: 'STRING', description: 'Instrução prática de USO para o paciente. Ex: "tomar em jejum". Nunca notas clínicas como "controle de metabólitos".' },
                    classification: { type: 'STRING', enum: ['common', 'retention', 'blue', 'yellow'] },
                    quantity: { type: 'INTEGER', description: 'Número de embalagens. Ex: 1, 2' },
                    quantityUnit: { type: 'STRING', description: 'Ex: "caixa", "frasco", "tubo"' },
                },
                required: ['pharmacologicalName', 'dose', 'dosage', 'route', 'classification', 'quantity', 'quantityUnit'],
            },
        },
        generalObservations: { type: 'STRING' },
    },
    required: ['reasoning', 'medications'],
};
export const structuredPrescriptionGenerateV1: PromptDefinition<StructuredPrescriptionGenerateInput, PrescriptionData> = {
    ref: { id: 'structured_prescription_generate', version: 1 },
    build(input) {
        const consultationBlock = buildConsultationInput(input);
        const system = `[prompt removed]`;
        const user = `[prompt removed]`;
        return {
            ref: structuredPrescriptionGenerateV1.ref,
            system,
            user,
            responseMimeType: 'application/json',
            responseSchema: PRESCRIPTION_SCHEMA,
            temperature: 0.2,
            maxTokens: 8000,
        };
    },
    parse(raw) {
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        const validRoutes = ['oral', 'topical', 'injectable', 'inhaled', 'nasal', 'ophthalmic', 'otic', 'rectal', 'vaginal', 'sublingual', 'transdermal', 'subcutaneous', 'intramuscular', 'intravenous'];
        const validClassifications = ['common', 'retention', 'blue', 'yellow'];
        const medications: PrescriptionMedication[] = (parsed.medications || []).map((m: Record<string, unknown>) => ({
            pharmacologicalName: String(m.pharmacologicalName || ''),
            commercialName: m.commercialName ? String(m.commercialName) : undefined,
            pharmaceuticalForm: m.pharmaceuticalForm ? String(m.pharmaceuticalForm) : undefined,
            dose: String(m.dose || ''),
            dosage: String(m.dosage || ''),
            route: (validRoutes.includes(String(m.route)) ? String(m.route) : 'oral') as MedicationRoute,
            quantity: Number(m.quantity) || 1,
            quantityUnit: String(m.quantityUnit || 'caixa'),
            duration: m.duration ? String(m.duration) : undefined,
            observations: m.observations ? String(m.observations) : undefined,
            classification: (validClassifications.includes(String(m.classification)) ? String(m.classification) : 'common') as MedicationClassification,
        }));
        return {
            medications,
            generalObservations: parsed.generalObservations ? String(parsed.generalObservations) : undefined,
        };
    },
};
