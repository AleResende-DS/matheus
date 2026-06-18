import { BadGatewayException, GatewayTimeoutException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AiAgentRunService } from './ai-agent-run.service';
import { AI_AGENT } from './ai-agent-type.constants';
type SanitizedPatientContext = {
    age?: number;
    gender?: 'MALE' | 'FEMALE' | 'OTHER';
    allergies?: string;
    bloodType?: string;
    notes?: string;
    pregnancy?: boolean;
    lactation?: boolean;
    conditions?: string[];
    chronicMedications?: string[];
};
type AiUsage = {
    promptTokens?: number;
    outputTokens?: number;
    totalTokens?: number;
    raw?: unknown;
};
type AiPromptRef = {
    id: string;
    version: number;
};
type AiRunMeta = {
    prompt?: AiPromptRef;
    provider: 'openai' | 'gemini';
    model: string;
    usage?: AiUsage;
};
export type AiCallContext = {
    userId: string;
    consultationId?: string;
    audioSeconds?: number;
    meta?: Record<string, unknown>;
};
export type TranscribeAudioRequest = {
    audioBase64: string;
    mimeType: string;
};
export type TranscribeWithFileUriRequest = {
    fileUri: string;
    fileName: string;
    mimeType: string;
};
export type TranscribeAudioResponse = {
    speechDetected: boolean;
    transcription: string;
    meta: AiRunMeta;
};
export type GeneratePatientSummaryRequest = {
    patientInfo: string;
    consultationsContext: string;
};
export type GeneratePatientSummaryResponse = {
    summary: string;
    meta: AiRunMeta;
};
export type GenerateMarkdownDocumentRequest = {
    consultationId: string;
    templatePrompt: string;
    transcription: string;
    relevantInfo?: string;
};
export type GenerateMarkdownDocumentResponse = {
    markdown: string;
    meta: AiRunMeta;
};
export type GenerateMarkdownDocumentStreamEvent = {
    type: 'chunk';
    text: string;
} | {
    type: 'done';
    markdown: string;
    meta: AiRunMeta;
} | {
    type: 'error';
    error: string;
};
export type ChatCompletionStreamEvent = {
    type: 'tool_status';
    tool: string;
    label: string;
} | {
    type: 'chunk';
    content: string;
} | {
    type: 'done';
    content: string;
    meta: AiRunMeta;
} | {
    type: 'error';
    error: string;
};
export interface ChatCompletionRequest {
    consultationId: string;
    userId: string;
    message: string;
    history: Array<{
        role: string;
        content: string;
    }>;
    context: {
        consultationContext: string;
        relevantInfo: string | null;
        documentAlerts: unknown;
        documents: Array<{
            type: string;
            markdown: string;
        }>;
    };
}
export type GenerateStructuredDocumentRequest = {
    consultationId: string;
    documentType: 'PRESCRIPTION' | 'EXAM_REQUEST' | 'CERTIFICATE' | 'REFERRAL' | 'ATTENDANCE_DECLARATION';
    transcription: string;
    relevantInfo?: string;
};
export type GenerateStructuredDocumentResponse = {
    structuredData: Record<string, unknown>;
    meta: AiRunMeta;
};
export type ImproveMarkdownDocumentRequest = {
    consultationId: string;
    markdown: string;
    instructions?: string;
};
export type ImproveMarkdownDocumentResponse = {
    markdown: string;
    meta: AiRunMeta;
};
export type ProcessRelevantFileRequest = {
    fileBuffer: Buffer;
    fileName: string;
    mimeType: string;
};
export type ProcessRelevantFileWithFileUriRequest = {
    fileUri: string;
    fileName: string;
    mimeType: string;
    originalFileName?: string;
};
export type ProcessRelevantFileResponse = {
    extractedText: string;
    meta: {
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
export type GenerateTemplateRequest = {
    description: string;
};
export type GenerateTemplateResponse = {
    name: string;
    prompt: string;
    meta: AiRunMeta;
};
export type FormatTemplateRequest = {
    content: string;
};
export type FormatTemplateResponse = {
    content: string;
    meta: AiRunMeta;
};
export type RefineTemplateRequest = {
    currentName: string;
    currentPrompt: string;
    instruction: string;
};
export type RefineTemplateResponse = {
    name: string;
    prompt: string;
    meta: AiRunMeta;
};
export type AlertLevel = 'critical' | 'high' | 'medium' | 'low';
export type DocumentAlert = {
    id: string;
    level: AlertLevel;
    title: string;
    description: string;
    suggestion: string;
    dismissed: boolean;
};
export type DocumentAlertsEntry = {
    alerts: DocumentAlert[];
    generatedAt: string;
};
export type DocumentAlertsResult = {
    byDocument: Record<string, DocumentAlertsEntry>;
    lastAnalyzedAt: string;
};
export type DismissedAlertInfo = {
    documentId: string;
    title: string;
    description: string;
};
export type AnalyzeDocumentAlertsRequest = {
    transcription: string;
    relevantInfo?: string;
    documents: Array<{
        id: string;
        type: string;
        markdown: string;
    }>;
    patientContext?: SanitizedPatientContext;
    dismissedAlerts?: DismissedAlertInfo[];
};
export type AnalyzeDocumentAlertsResponse = {
    alerts: DocumentAlertsResult;
    meta: AiRunMeta;
};
export type GenerateConsultationTitleRequest = {
    transcription: string;
};
export type GenerateConsultationTitleResponse = {
    title: string;
    meta: AiRunMeta;
};
export type UpdatePatientDataRequest = {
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
export type PatientDataOperation = {
    reasoning: string;
    field: 'allergies' | 'familyHistory' | 'personalHistory' | 'activeMedications' | 'activeDiagnoses' | 'surgicalHistory';
    action: 'add' | 'remove';
    value: string;
};
export type UpdatePatientDataResponse = {
    operations: PatientDataOperation[];
    meta: AiRunMeta;
};
@Injectable()
export class AgentsClient {
    private readonly baseUrl: string;
    constructor(private readonly config: ConfigService, private readonly aiAgentRuns: AiAgentRunService) {
        const raw = this.config.get<string>('AGENTS_URL') || 'http://localhost:3344';
        const trimmed = raw.replace(/\/+$/, '');
        this.baseUrl = trimmed.replace(/\/v1$/, '');
    }
    async generateMarkdownDocument(request: GenerateMarkdownDocumentRequest, ctx: AiCallContext): Promise<GenerateMarkdownDocumentResponse> {
        return this.postJson<GenerateMarkdownDocumentResponse>('/v1/documents/generate', request, AI_AGENT.MARKDOWN_DOCUMENT_GENERATE, ctx);
    }
    async *generateMarkdownDocumentStream(request: GenerateMarkdownDocumentRequest, ctx: AiCallContext): AsyncGenerator<GenerateMarkdownDocumentStreamEvent> {
        yield* this.streamAndLog(AI_AGENT.MARKDOWN_DOCUMENT_GENERATE, ctx, this.sseStream<GenerateMarkdownDocumentStreamEvent>(`${this.baseUrl}/v1/documents/generate-stream`, request));
    }
    async *chatCompletionStream(request: ChatCompletionRequest, ctx: AiCallContext): AsyncGenerator<ChatCompletionStreamEvent> {
        yield* this.streamAndLog(AI_AGENT.CONSULTATION_CHAT, ctx, this.sseStream<ChatCompletionStreamEvent>(`${this.baseUrl}/v1/chat/completion`, request));
    }
    async generateStructuredDocument(request: GenerateStructuredDocumentRequest, ctx: AiCallContext): Promise<GenerateStructuredDocumentResponse> {
        return this.postJson<GenerateStructuredDocumentResponse>('/v1/documents/generate-structured', request, AI_AGENT.STRUCTURED_DOCUMENT_GENERATE, ctx);
    }
    async improveMarkdownDocument(request: ImproveMarkdownDocumentRequest, ctx: AiCallContext): Promise<ImproveMarkdownDocumentResponse> {
        return this.postJson<ImproveMarkdownDocumentResponse>('/v1/documents/improve', request, AI_AGENT.IMPROVE_MARKDOWN_DOCUMENT, ctx);
    }
    async transcribeAudio(request: TranscribeAudioRequest, ctx: AiCallContext): Promise<TranscribeAudioResponse> {
        return this.postJson<TranscribeAudioResponse>('/v1/ai/transcribe-audio', request, AI_AGENT.TRANSCRIPTION, ctx);
    }
    async transcribeWithFileUri(request: TranscribeWithFileUriRequest, ctx: AiCallContext): Promise<TranscribeAudioResponse> {
        return this.postJson<TranscribeAudioResponse>('/v1/ai/transcribe-with-file', request, AI_AGENT.TRANSCRIPTION, ctx);
    }
    async generatePatientSummary(request: GeneratePatientSummaryRequest, ctx: AiCallContext): Promise<GeneratePatientSummaryResponse> {
        return this.postJson<GeneratePatientSummaryResponse>('/v1/ai/patient-summary', request, AI_AGENT.PATIENT_SUMMARY_GENERATE, ctx);
    }
    async processRelevantFile(request: ProcessRelevantFileRequest, ctx: AiCallContext): Promise<ProcessRelevantFileResponse> {
        const base64Buffer = request.fileBuffer.toString('base64');
        const payload = {
            fileBase64: base64Buffer,
            fileName: request.fileName,
            mimeType: request.mimeType,
        };
        return this.postJson<ProcessRelevantFileResponse>('/v1/ai/process-relevant-file', payload, AI_AGENT.PROCESS_RELEVANT_FILE, ctx);
    }
    async processRelevantFileWithFileUri(request: ProcessRelevantFileWithFileUriRequest, ctx: AiCallContext): Promise<ProcessRelevantFileResponse> {
        return this.postJson<ProcessRelevantFileResponse>('/v1/ai/process-relevant-file-with-file', request, AI_AGENT.PROCESS_RELEVANT_FILE, ctx);
    }
    async generateTemplate(request: GenerateTemplateRequest, ctx: AiCallContext): Promise<GenerateTemplateResponse> {
        return this.postJson<GenerateTemplateResponse>('/v1/ai/generate-template', request, AI_AGENT.TEMPLATE_GENERATE, ctx);
    }
    async formatTemplate(request: FormatTemplateRequest, ctx: AiCallContext): Promise<FormatTemplateResponse> {
        return this.postJson<FormatTemplateResponse>('/v1/ai/format-template', request, AI_AGENT.TEMPLATE_FORMAT, ctx);
    }
    async refineTemplate(request: RefineTemplateRequest, ctx: AiCallContext): Promise<RefineTemplateResponse> {
        return this.postJson<RefineTemplateResponse>('/v1/ai/refine-template', request, AI_AGENT.TEMPLATE_REFINE, ctx);
    }
    async analyzeDocumentAlerts(request: AnalyzeDocumentAlertsRequest, ctx: AiCallContext): Promise<AnalyzeDocumentAlertsResponse> {
        return this.postJson<AnalyzeDocumentAlertsResponse>('/v1/ai/analyze-document-alerts', request, AI_AGENT.DOCUMENT_ALERTS_ANALYZE, ctx);
    }
    async generateConsultationTitle(request: GenerateConsultationTitleRequest, ctx: AiCallContext): Promise<GenerateConsultationTitleResponse> {
        return this.postJson<GenerateConsultationTitleResponse>('/v1/ai/generate-consultation-title', request, AI_AGENT.CONSULTATION_TITLE_GENERATE, ctx);
    }
    async updatePatientData(request: UpdatePatientDataRequest, ctx: AiCallContext): Promise<UpdatePatientDataResponse> {
        return this.postJson<UpdatePatientDataResponse>('/v1/ai/update-patient-data', request, AI_AGENT.PATIENT_DATA_UPDATE, ctx);
    }
    private async postJson<T>(path: string, body: unknown, agent: string, ctx: AiCallContext): Promise<T> {
        const url = `${this.baseUrl}${path}`;
        const start = Date.now();
        const controller = new AbortController();
        const timeoutMs = Number(this.config.get<string>('AGENTS_TIMEOUT_MS') || '120000');
        const timeout = setTimeout(() => controller.abort(), timeoutMs);
        try {
            const res = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
                signal: controller.signal,
            });
            const text = await res.text();
            if (!res.ok) {
                throw new Error(`Agents service error (${res.status}): ${text}`);
            }
            const result = JSON.parse(text) as T;
            const meta = (result as any)?.meta;
            await this.aiAgentRuns.recordRunSafe({
                userId: ctx.userId,
                consultationId: ctx.consultationId,
                agent,
                status: 'SUCCESS',
                durationMs: Date.now() - start,
                provider: meta?.provider ?? null,
                model: meta?.model ?? null,
                promptId: meta?.prompt?.id ?? null,
                promptVersion: meta?.prompt?.version ?? null,
                promptTokens: meta?.usage?.promptTokens ?? null,
                outputTokens: meta?.usage?.outputTokens ?? null,
                totalTokens: meta?.usage?.totalTokens ?? null,
                audioSeconds: ctx.audioSeconds,
                meta: this.buildLogMeta(ctx.meta, meta?.usage?.raw),
            });
            return result;
        }
        catch (error: any) {
            await this.aiAgentRuns.recordRunSafe({
                userId: ctx.userId,
                consultationId: ctx.consultationId,
                agent,
                status: 'ERROR',
                durationMs: Date.now() - start,
                errorMessage: String(error?.message || error),
                audioSeconds: ctx.audioSeconds,
                meta: ctx.meta,
            });
            const name = String(error?.name || '');
            const message = String(error?.message || '');
            if (name === 'AbortError' || message.toLowerCase().includes('aborted')) {
                throw new GatewayTimeoutException(`Agents service timeout after ${timeoutMs}ms`);
            }
            const cause = error?.cause as any;
            const causeCode = String(cause?.code || '');
            const causeMessage = String(cause?.message || '');
            const details = [causeCode, causeMessage].filter(Boolean).join(' - ');
            const upstreamMessage = message && message !== 'fetch failed' ? `Erro: ${message}.` : '';
            throw new BadGatewayException([
                'Falha ao comunicar com o serviço de Agents.',
                `URL: ${url}.`,
                upstreamMessage,
                details ? `Detalhes: ${details}.` : '',
                'Verifique se o serviço @yourbrand/agents está rodando e se AGENTS_URL está correto.',
            ]
                .filter(Boolean)
                .join(' '));
        }
        finally {
            clearTimeout(timeout);
        }
    }
    private async *sseStream<T>(url: string, body: unknown): AsyncGenerator<T> {
        const timeoutMs = Number(this.config.get<string>('AGENTS_TIMEOUT_MS') || '120000');
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), timeoutMs);
        try {
            const res = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
                signal: controller.signal,
            });
            if (!res.ok) {
                const text = await res.text();
                throw new BadGatewayException(`Agents service error (${res.status}): ${text}`);
            }
            const reader = res.body!.getReader();
            const decoder = new TextDecoder();
            let buffer = '';
            while (true) {
                const { done, value } = await reader.read();
                if (done)
                    break;
                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop() ?? '';
                for (const line of lines) {
                    if (!line.startsWith('data: '))
                        continue;
                    try {
                        const event = JSON.parse(line.slice(6)) as T;
                        yield event;
                    }
                    catch {
                    }
                }
            }
        }
        catch (error: any) {
            const name = String(error?.name || '');
            const message = String(error?.message || '');
            if (name === 'AbortError' || message.toLowerCase().includes('aborted')) {
                throw new GatewayTimeoutException(`Agents service timeout after ${timeoutMs}ms`);
            }
            throw error;
        }
        finally {
            clearTimeout(timeout);
        }
    }
    private async *streamAndLog<T extends {
        type: string;
    }>(agent: string, ctx: AiCallContext, generator: AsyncGenerator<T>): AsyncGenerator<T> {
        const start = Date.now();
        let meta: any = null;
        let errorMsg: string | undefined;
        try {
            for await (const event of generator) {
                if ((event as any).type === 'done' && (event as any).meta) {
                    meta = (event as any).meta;
                }
                if ((event as any).type === 'error') {
                    errorMsg = (event as any).error;
                }
                yield event;
            }
        }
        catch (error: any) {
            errorMsg = error?.message;
            throw error;
        }
        finally {
            await this.aiAgentRuns.recordRunSafe({
                userId: ctx.userId,
                consultationId: ctx.consultationId,
                agent,
                status: errorMsg ? 'ERROR' : 'SUCCESS',
                durationMs: Date.now() - start,
                provider: meta?.provider ?? null,
                model: meta?.model ?? null,
                promptId: meta?.prompt?.id ?? null,
                promptVersion: meta?.prompt?.version ?? null,
                promptTokens: meta?.usage?.promptTokens ?? null,
                outputTokens: meta?.usage?.outputTokens ?? null,
                totalTokens: meta?.usage?.totalTokens ?? null,
                errorMessage: errorMsg,
                meta: this.buildLogMeta(ctx.meta, meta?.usage?.raw),
            });
        }
    }
    private buildLogMeta(callerMeta?: Record<string, unknown>, usageRaw?: unknown): Record<string, unknown> | undefined {
        const parts: Record<string, unknown> = {};
        if (callerMeta)
            Object.assign(parts, callerMeta);
        if (usageRaw)
            parts.usageMetadata = usageRaw;
        return Object.keys(parts).length > 0 ? parts : undefined;
    }
}
