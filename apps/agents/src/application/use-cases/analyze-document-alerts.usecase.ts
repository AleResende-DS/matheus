import { Inject, Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import type { ChatModelPort } from '../ports/chat-model.port';
import type { AiModelsPort } from '../ports/ai-models.port';
import { CHAT_MODEL, AI_MODELS } from '../tokens';
import { documentAlertsAnalyzeV1, type DocumentAlertsAnalyzeInput } from '../prompt-core';
import type { DocumentAlert, DocumentAlertsResult, AlertLevel } from '@yourbrand/shared';
export type DismissedAlertInfo = {
    documentId: string;
    title: string;
    description: string;
};
export type AnalyzeDocumentAlertsInput = {
    transcription: string;
    relevantInfo?: string;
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
export type AnalyzeDocumentAlertsResult = {
    alerts: DocumentAlertsResult;
    meta: {
        prompt: {
            id: string;
            version: number;
        };
        provider: string;
        model: string;
        usage?: {
            promptTokens?: number;
            outputTokens?: number;
            totalTokens?: number;
            raw?: unknown;
        };
    };
};
const ALERT_LEVEL_PRIORITY: Record<AlertLevel, number> = {
    critical: 0,
    high: 1,
    medium: 2,
    low: 3,
};
@Injectable()
export class AnalyzeDocumentAlertsUseCase {
    constructor(
    @Inject(CHAT_MODEL)
    private readonly chat: ChatModelPort, 
    @Inject(AI_MODELS)
    private readonly models: AiModelsPort) { }
    async execute(input: AnalyzeDocumentAlertsInput): Promise<AnalyzeDocumentAlertsResult> {
        if (!input.documents.length) {
            return {
                alerts: {
                    byDocument: {},
                    lastAnalyzedAt: new Date().toISOString(),
                },
                meta: {
                    prompt: { id: 'document_alerts_analyze', version: 1 },
                    provider: 'none',
                    model: 'none',
                },
            };
        }
        const promptInput: DocumentAlertsAnalyzeInput = {
            transcription: input.transcription,
            relevantInfo: input.relevantInfo,
            documents: input.documents,
            patientContext: input.patientContext,
            dismissedAlerts: input.dismissedAlerts,
        };
        const prompt = documentAlertsAnalyzeV1.build(promptInput);
        const result = await this.chat.generateText({
            system: prompt.system,
            user: prompt.user,
            model: this.models.getModel('DOCUMENT_ALERTS_ANALYZE'),
            temperature: prompt.temperature,
            maxTokens: prompt.maxTokens,
            timeoutMs: this.models.getTimeoutMs(),
            thinkingBudget: prompt.thinkingBudget,
            responseMimeType: prompt.responseMimeType,
        });
        const parsed = documentAlertsAnalyzeV1.parse(result.text);
        const now = new Date().toISOString();
        const alertsResult: DocumentAlertsResult = {
            byDocument: {},
            lastAnalyzedAt: now,
        };
        for (const [docId, entry] of Object.entries(parsed.byDocument)) {
            const alertsWithIds: DocumentAlert[] = entry.alerts
                .map((alert): DocumentAlert => ({
                ...alert,
                id: uuidv4(),
                dismissed: false,
            }))
                .sort((a, b) => ALERT_LEVEL_PRIORITY[a.level] - ALERT_LEVEL_PRIORITY[b.level]);
            alertsResult.byDocument[docId] = {
                alerts: alertsWithIds,
                generatedAt: now,
            };
        }
        for (const doc of input.documents) {
            if (!alertsResult.byDocument[doc.id]) {
                alertsResult.byDocument[doc.id] = {
                    alerts: [],
                    generatedAt: now,
                };
            }
        }
        return {
            alerts: alertsResult,
            meta: {
                prompt: { id: prompt.ref.id, version: prompt.ref.version },
                provider: result.meta.provider,
                model: result.meta.model,
                usage: result.meta.usage
                    ? {
                        promptTokens: result.meta.usage.promptTokens,
                        outputTokens: result.meta.usage.outputTokens,
                        totalTokens: result.meta.usage.totalTokens,
                        raw: result.meta.usage.raw,
                    }
                    : undefined,
            },
        };
    }
}
