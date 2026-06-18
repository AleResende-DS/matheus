import type { PromptDefinition } from '../prompt-types';
export type PatientDataUpdateInput = {
    transcription: string;
    prescriptions: Array<{
        pharmacologicalName: string;
        commercialName?: string;
        dose: string;
        dosage: string;
        duration?: string;
        observations?: string;
    }>;
    currentMedicalData: {
        allergies?: string[];
        familyHistory?: string[];
        personalHistory?: string[];
        activeMedications?: string[];
        activeDiagnoses?: string[];
        surgicalHistory?: string[];
    };
};
type MedicalDataField = 'allergies' | 'familyHistory' | 'personalHistory' | 'activeMedications' | 'activeDiagnoses' | 'surgicalHistory';
export type PatientDataOperation = {
    reasoning: string;
    field: MedicalDataField;
    action: 'add' | 'remove';
    value: string;
};
export type PatientDataUpdateOutput = {
    operations: PatientDataOperation[];
};
const VALID_FIELDS: MedicalDataField[] = [
    'allergies',
    'familyHistory',
    'personalHistory',
    'activeMedications',
    'activeDiagnoses',
    'surgicalHistory',
];
const RESPONSE_SCHEMA = {
    type: 'OBJECT',
    properties: {
        operations: {
            type: 'ARRAY',
            items: {
                type: 'OBJECT',
                properties: {
                    reasoning: {
                        type: 'STRING',
                        description: 'Raciocínio detalhado explicando POR QUE esta operação está sendo feita. Cite trechos da transcrição ou dados da prescrição que justificam a decisão.',
                    },
                    field: {
                        type: 'STRING',
                        enum: [
                            'allergies',
                            'familyHistory',
                            'personalHistory',
                            'activeMedications',
                            'activeDiagnoses',
                            'surgicalHistory',
                        ],
                        description: 'Campo do medicalData a ser atualizado.',
                    },
                    action: {
                        type: 'STRING',
                        enum: ['add', 'remove'],
                        description: 'Ação: "add" para adicionar novo item, "remove" para remover item existente.',
                    },
                    value: {
                        type: 'STRING',
                        description: 'Valor a adicionar ou remover. Para "remove", use o valor EXATO como consta no campo atual.',
                    },
                },
                required: ['reasoning', 'field', 'action', 'value'],
            },
        },
    },
    required: ['operations'],
};
export const patientDataUpdateV1: PromptDefinition<PatientDataUpdateInput, PatientDataUpdateOutput> = {
    ref: { id: 'patient_data_update', version: 1 },
    build(input) {
        const md = input.currentMedicalData;
        const currentDataParts: string[] = [];
        if (md.allergies?.length)
            currentDataParts.push(`Alergias: ${md.allergies.join(', ')}`);
        else
            currentDataParts.push('Alergias: (nenhuma cadastrada)');
        if (md.familyHistory?.length)
            currentDataParts.push(`Histórico Familiar: ${md.familyHistory.join(', ')}`);
        else
            currentDataParts.push('Histórico Familiar: (nenhum cadastrado)');
        if (md.personalHistory?.length)
            currentDataParts.push(`Histórico Pessoal: ${md.personalHistory.join(', ')}`);
        else
            currentDataParts.push('Histórico Pessoal: (nenhum cadastrado)');
        if (md.activeMedications?.length)
            currentDataParts.push(`Medicações em Uso Contínuo: ${md.activeMedications.join(', ')}`);
        else
            currentDataParts.push('Medicações em Uso Contínuo: (nenhuma cadastrada)');
        if (md.activeDiagnoses?.length)
            currentDataParts.push(`Diagnósticos Ativos: ${md.activeDiagnoses.join(', ')}`);
        else
            currentDataParts.push('Diagnósticos Ativos: (nenhum cadastrado)');
        if (md.surgicalHistory?.length)
            currentDataParts.push(`Histórico Cirúrgico: ${md.surgicalHistory.join(', ')}`);
        else
            currentDataParts.push('Histórico Cirúrgico: (nenhum cadastrado)');
        const currentDataBlock = currentDataParts.join('\n');
        let prescriptionsBlock = '(nenhuma prescrição gerada nesta consulta)';
        if (input.prescriptions.length > 0) {
            prescriptionsBlock = input.prescriptions
                .map((p) => {
                const parts = [`- ${p.pharmacologicalName} ${p.dose}`];
                if (p.commercialName)
                    parts[0] += ` (${p.commercialName})`;
                parts.push(`  Posologia: ${p.dosage}`);
                if (p.duration)
                    parts.push(`  Duração: ${p.duration}`);
                if (p.observations)
                    parts.push(`  Obs: ${p.observations}`);
                return parts.join('\n');
            })
                .join('\n');
        }
        const system = `[prompt removed]`;
        const user = `[prompt removed]`;
        return {
            ref: patientDataUpdateV1.ref,
            system,
            user,
            responseMimeType: 'application/json',
            responseSchema: RESPONSE_SCHEMA,
            temperature: 0.1,
            thinkingBudget: 8000,
            maxTokens: 4000,
        };
    },
    parse(raw) {
        let record: Record<string, unknown>;
        try {
            const trimmed = String(raw ?? '').trim();
            let jsonStr = trimmed;
            if (jsonStr.startsWith('```')) {
                jsonStr = jsonStr.replace(/^```(?:json)?\s*\n?/, '').replace(/\n?```$/, '');
            }
            const parsed = jsonStr ? JSON.parse(jsonStr) : {};
            record = parsed && typeof parsed === 'object' && !Array.isArray(parsed)
                ? parsed
                : { operations: Array.isArray(parsed) ? parsed : [] };
        }
        catch {
            console.error('[PatientDataUpdate] Failed to parse response:', String(raw).slice(0, 500));
            return { operations: [] };
        }
        const rawOps = record.operations;
        if (!Array.isArray(rawOps)) {
            return { operations: [] };
        }
        const operations: PatientDataOperation[] = rawOps
            .filter((op): op is Record<string, unknown> => op !== null && typeof op === 'object')
            .filter((op) => {
            return (typeof op.reasoning === 'string' &&
                VALID_FIELDS.includes(op.field as MedicalDataField) &&
                (op.action === 'add' || op.action === 'remove') &&
                typeof op.value === 'string' &&
                op.value.trim().length > 0);
        })
            .map((op) => ({
            reasoning: String(op.reasoning).trim(),
            field: op.field as MedicalDataField,
            action: op.action as 'add' | 'remove',
            value: String(op.value).trim(),
        }));
        return { operations };
    },
};
