import type { PromptDefinition } from '../prompt-types';
import type { AlertLevel, DocumentAlert } from '@yourbrand/shared';
import { buildConsultationInput } from '../consultation-input';
import type { ConsultationInput } from '../consultation-input';
export type DismissedAlertInfo = {
    documentId: string;
    title: string;
    description: string;
};
export type DocumentAlertsAnalyzeInput = ConsultationInput & {
    documents: Array<{
        id: string;
        type: string;
        markdown: string;
    }>;
    patientContext?: {
        age?: number;
        gender?: string;
        allergies?: string;
        conditions?: string[];
        chronicMedications?: string[];
    };
    dismissedAlerts?: DismissedAlertInfo[];
};
export type DocumentAlertsAnalyzeOutput = {
    byDocument: Record<string, {
        alerts: Array<Omit<DocumentAlert, 'id' | 'dismissed'>>;
    }>;
};
export const documentAlertsAnalyzeV1: PromptDefinition<DocumentAlertsAnalyzeInput, DocumentAlertsAnalyzeOutput> = {
    ref: { id: 'document_alerts_analyze', version: 1 },
    build(input) {
        const system = `[prompt removed]`;
        let patientSection = '';
        if (input.patientContext) {
            const ctx = input.patientContext;
            const parts: string[] = [];
            if (ctx.age)
                parts.push(`Idade: ${ctx.age} anos`);
            if (ctx.gender)
                parts.push(`Sexo: ${ctx.gender}`);
            if (ctx.allergies)
                parts.push(`Alergias: ${ctx.allergies}`);
            if (ctx.conditions?.length)
                parts.push(`Condições: ${ctx.conditions.join(', ')}`);
            if (ctx.chronicMedications?.length)
                parts.push(`Medicamentos de uso contínuo: ${ctx.chronicMedications.join(', ')}`);
            if (parts.length > 0) {
                patientSection = `\n\n<patientContext>\n${parts.join('\n')}\n</patientContext>`;
            }
        }
        let dismissedSection = '';
        if (input.dismissedAlerts && input.dismissedAlerts.length > 0) {
            const dismissedItems = input.dismissedAlerts
                .map((alert) => `- Documento ${alert.documentId}: "${alert.title}" - ${alert.description}`)
                .join('\n');
            dismissedSection = `\n\n<dismissedAlerts>
[prompt removed]
${dismissedItems}
</dismissedAlerts>`;
        }
        const documentsSection = input.documents
            .map((doc) => `<document id="${doc.id}" type="${doc.type}">
${doc.markdown}
</document>`)
            .join('\n\n');
        const user = `[prompt removed]`;
        return {
            ref: documentAlertsAnalyzeV1.ref,
            system,
            user,
            responseMimeType: 'application/json',
            temperature: 0.1,
            thinkingBudget: 6000,
        };
    },
    parse(raw) {
        const trimmed = String(raw || '').trim();
        let jsonStr = trimmed;
        if (jsonStr.startsWith('```')) {
            jsonStr = jsonStr.replace(/^```(?:json)?\s*\n?/, '').replace(/\n?```$/, '');
        }
        try {
            const parsed = JSON.parse(jsonStr);
            if (!parsed.byDocument || typeof parsed.byDocument !== 'object') {
                return { byDocument: {} };
            }
            const normalized: DocumentAlertsAnalyzeOutput = { byDocument: {} };
            for (const [docId, entry] of Object.entries(parsed.byDocument)) {
                const docEntry = entry as {
                    alerts?: unknown[];
                };
                if (!docEntry.alerts || !Array.isArray(docEntry.alerts)) {
                    normalized.byDocument[docId] = { alerts: [] };
                    continue;
                }
                const validAlerts = docEntry.alerts
                    .filter((alert): alert is Record<string, unknown> => alert !== null && typeof alert === 'object')
                    .filter((alert) => {
                    const validLevels: AlertLevel[] = ['critical', 'high', 'medium', 'low'];
                    return (validLevels.includes(alert.level as AlertLevel) &&
                        typeof alert.title === 'string' &&
                        typeof alert.description === 'string' &&
                        typeof alert.suggestion === 'string');
                })
                    .map((alert) => ({
                    level: alert.level as AlertLevel,
                    title: String(alert.title).slice(0, 60),
                    description: String(alert.description).slice(0, 200),
                    suggestion: String(alert.suggestion).slice(0, 150),
                }));
                normalized.byDocument[docId] = { alerts: validAlerts };
            }
            return normalized;
        }
        catch (error) {
            console.error('Failed to parse document alerts response:', error);
            return { byDocument: {} };
        }
    },
};
