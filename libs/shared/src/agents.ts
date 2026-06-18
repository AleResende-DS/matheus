import type { Gender } from './types';
export type AgentWarningSeverity = 'low' | 'medium' | 'high';
export interface AgentWarning {
    severity: AgentWarningSeverity;
    message: string;
    code?: string;
    details?: string;
}
export interface AgentReference {
    source: 'rag';
    title?: string;
    snippet: string;
    score?: number;
    metadata?: Record<string, unknown>;
}
export interface AgentRunMeta {
    provider?: 'openai' | 'gemini';
    model?: string;
    usage?: {
        promptTokens?: number;
        outputTokens?: number;
        totalTokens?: number;
    };
    confidence?: number;
    rationale?: string;
    warnings?: AgentWarning[];
    references?: AgentReference[];
    disclaimer?: string;
}
export interface SanitizedPatientContext {
    age?: number;
    gender?: Gender;
    allergies?: string;
    bloodType?: string;
    pregnancy?: boolean;
    lactation?: boolean;
    conditions?: string[];
    chronicMedications?: string[];
    notes?: string;
}
export type AlertLevel = 'critical' | 'high' | 'medium' | 'low';
export interface DocumentAlert {
    id: string;
    level: AlertLevel;
    title: string;
    description: string;
    suggestion: string;
    dismissed: boolean;
}
export interface DocumentAlertsEntry {
    alerts: DocumentAlert[];
    generatedAt: string;
}
export interface DocumentAlertsResult {
    byDocument: Record<string, DocumentAlertsEntry>;
    lastAnalyzedAt: string;
}
export interface AnalyzeDocumentAlertsRequest {
    transcription: string;
    relevantInfo?: string;
    documents: Array<{
        id: string;
        type: string;
        markdown: string;
    }>;
    patientContext?: SanitizedPatientContext;
}
export interface AnalyzeDocumentAlertsResponse {
    alerts: DocumentAlertsResult;
    meta?: AgentRunMeta;
}
