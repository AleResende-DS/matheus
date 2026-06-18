import type { ConsultationStats, RecentConsultation } from '@yourbrand/shared';
import type { BillingStatusResponse, TrialPhase, BillingInterval, PlanStatus } from '@/lib/billing/billing.types';
import { documentTemplatesApi } from './api-services/document-templates';
import type { MyReferralData } from '@/types/referral';
import type { Notification } from '@/types/notification';
import type { AdminOverview, AdminAiUsage, AdminLeadsResponse, AiModelPricing, UnknownModel } from '@/types/admin';
export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3333';
interface RequestOptions {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: any;
    headers?: Record<string, string>;
    signal?: AbortSignal;
}
class ApiClient {
    private baseUrl: string;
    constructor(baseUrl: string) {
        this.baseUrl = baseUrl;
    }
    async request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
        const { method = 'GET', body, headers = {}, signal } = options;
        const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
        const requestHeaders: Record<string, string> = {
            ...headers,
        };
        if (!isFormData) {
            requestHeaders['Content-Type'] = 'application/json';
        }
        const response = await fetch(`${this.baseUrl}/api${endpoint}`, {
            method,
            headers: requestHeaders,
            credentials: 'include',
            signal,
            body: body
                ? isFormData
                    ? (body as FormData)
                    : JSON.stringify(body)
                : undefined,
        });
        const data = await response.json();
        if (!response.ok) {
            const message = typeof data?.message === 'string'
                ? data.message
                : data?.message?.message || 'Erro na requisição';
            const error = new ApiError(message, response.status, data);
            if (error.isSubscriptionBlocked()) {
                triggerSubscriptionBlocked();
            }
            throw error;
        }
        return data.data;
    }
    async forgotPassword(email: string) {
        return this.request<{
            message: string;
        }>('/password/forgot', {
            method: 'POST',
            body: { email },
        });
    }
    async validateResetToken(token: string) {
        return this.request<{
            valid: boolean;
            email?: string;
            message?: string;
        }>(`/password/validate/${token}`);
    }
    async resetPassword(token: string, newPassword: string) {
        return this.request<{
            message: string;
        }>('/password/reset', {
            method: 'POST',
            body: { token, newPassword },
        });
    }
    async getProfile() {
        return this.request<any>('/user/profile');
    }
    async updateProfile(data: Record<string, any>) {
        return this.request<any>('/user/profile', { method: 'PATCH', body: data });
    }
    async uploadUserPhoto(file: File) {
        const form = new FormData();
        form.append('file', file);
        return this.request<{
            url: string;
            key: string;
        }>('/user/photo', {
            method: 'POST',
            body: form,
        });
    }
    async checkIsAdmin() {
        return this.request<{
            isAdmin: boolean;
        }>('/user/is-admin');
    }
    async createFeedback(type: 'FEEDBACK' | 'SUGGESTION', content: string) {
        return this.request<{
            id: string;
            type: string;
            content: string;
            createdAt: string;
        }>('/feedback', { method: 'POST', body: { type, content } });
    }
    async exportConsultationsCsv(params?: {
        start?: string;
        end?: string;
    }) {
        const query = params ? '?' + new URLSearchParams(params as any).toString() : '';
        return this.request<{
            filename: string;
            csv: string;
        }>(`/export/consultations/csv${query}`);
    }
    async createConsultation(patientId?: string) {
        return this.request<any>('/consultations', { method: 'POST', body: { patientId } });
    }
    async getConsultation(id: string) {
        return this.request<any>(`/consultations/${id}`);
    }
    async getConsultations(params?: {
        page?: number;
        pageSize?: number;
        search?: string;
        showCompleted?: string | boolean;
        start?: string;
        end?: string;
        order?: "newest" | "oldest" | "favorites";
        sortBy?: string;
        sortDirection?: 'asc' | 'desc';
        noDocuments?: boolean;
    }) {
        const query = params ? '?' + new URLSearchParams(params as any).toString() : '';
        return this.request<{
            data: any[];
            pagination: any;
        }>(`/consultations${query}`);
    }
    async toggleConsultationFavorite(id: string) {
        return this.request<{
            isFavorite: boolean;
        }>(`/consultations/${id}/favorite/toggle`, { method: 'POST' });
    }
    async toggleConsultationSecurityIgnore(id: string) {
        return this.request<{
            securityIgnored: boolean;
        }>(`/consultations/${id}/security-ignore/toggle`, { method: 'POST' });
    }
    async processRelevantFile(consultationId: string, file: File) {
        const form = new FormData();
        form.append('file', file);
        return this.request<{
            id: string;
            name: string;
            size: number;
            url?: string | null;
            extractedText: string;
            relevantInfo: string;
            status: 'completed' | 'error';
            uploadedAt: string;
        }>(`/consultations/${consultationId}/process-relevant-file`, {
            method: 'POST',
            body: form,
        });
    }
    async updateConsultationTitle(consultationId: string, title: string) {
        return this.request<{
            success: boolean;
        }>(`/consultations/${consultationId}/title`, {
            method: 'PATCH',
            body: { title },
        });
    }
    async updateRelevantInfo(consultationId: string, text: string) {
        return this.request<{
            success: boolean;
        }>(`/consultations/${consultationId}/relevant-info`, {
            method: 'PATCH',
            body: { relevantInfo: text },
        });
    }
    async deleteRelevantFile(consultationId: string, fileId: string): Promise<{
        success: boolean;
    }> {
        return this.request<{
            success: boolean;
        }>(`/consultations/${consultationId}/relevant-files/${fileId}`, {
            method: 'DELETE',
        });
    }
    async getConsultationStats(params: {
        start?: string;
        end?: string;
        today?: string;
    }) {
        const query = new URLSearchParams();
        if (params.start)
            query.set('start', params.start);
        if (params.end)
            query.set('end', params.end);
        if (params.today)
            query.set('today', params.today);
        const qs = query.toString();
        return this.request<ConsultationStats>(`/consultations/stats${qs ? `?${qs}` : ''}`);
    }
    async getRecentConsultations(limit?: number) {
        const query = limit ? `?limit=${limit}` : '';
        return this.request<RecentConsultation[]>(`/consultations/recent${query}`);
    }
    async getConsultationDocuments(consultationId: string) {
        return this.request<any[]>(`/documents/consultation/${consultationId}`);
    }
    async getDocument(documentId: string) {
        return this.request<any>(`/documents/${documentId}`);
    }
    async generateMarkdownDocument(consultationId: string, templateId: string) {
        return this.request<{
            documentId: string;
        }>(`/documents/consultation/${consultationId}/generate`, {
            method: 'POST',
            body: { templateId },
        });
    }
    async *generateMarkdownDocumentStream(consultationId: string, templateId: string): AsyncGenerator<{
        type: 'chunk';
        text: string;
    } | {
        type: 'status';
        message: string;
    } | {
        type: 'done';
        documentId: string;
    } | {
        type: 'error';
        error: string;
    }> {
        const response = await fetch(`${this.baseUrl}/api/documents/consultation/${consultationId}/generate-stream`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ templateId }),
        });
        if (!response.ok) {
            const text = await response.text().catch(() => 'Erro desconhecido');
            throw new Error(`Falha ao gerar documento: ${text}`);
        }
        const reader = response.body!.getReader();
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
                    const event = JSON.parse(line.slice(6));
                    yield event;
                }
                catch {
                }
            }
        }
    }
    async createBlankDocument(consultationId: string, data: {
        title: string;
        type?: string;
    }) {
        return this.request<{
            documentId: string;
        }>(`/documents/consultation/${consultationId}/blank`, {
            method: 'POST',
            body: data,
        });
    }
    async updateDocumentMarkdown(documentId: string, markdown: string) {
        return this.request<any>(`/documents/${documentId}/markdown`, {
            method: 'PATCH',
            body: { markdown },
        });
    }
    async updateDocumentStructuredData(documentId: string, structuredData: unknown) {
        return this.request<any>(`/documents/${documentId}/structured-data`, {
            method: 'PATCH',
            body: { structuredData },
        });
    }
    async improveDocumentMarkdown(documentId: string, instructions?: string) {
        return this.request<any>(`/documents/${documentId}/improve`, {
            method: 'POST',
            body: { instructions },
        });
    }
    async markDocumentAsRead(documentId: string) {
        return this.request<{
            success: boolean;
        }>(`/documents/${documentId}/mark-read`, {
            method: 'PATCH',
        });
    }
    async getPatients(params?: {
        page?: number;
        pageSize?: number;
        search?: string;
    }) {
        const searchParams = new URLSearchParams();
        if (params?.page)
            searchParams.set('page', String(params.page));
        if (params?.pageSize)
            searchParams.set('pageSize', String(params.pageSize));
        if (params?.search)
            searchParams.set('search', params.search);
        const qs = searchParams.toString();
        return this.request<any>(`/patients${qs ? `?${qs}` : ''}`);
    }
    async getPatient(id: string) {
        return this.request<any>(`/patients/${id}`);
    }
    async createPatient(data: Record<string, any>) {
        return this.request<any>('/patients', { method: 'POST', body: data });
    }
    async updatePatient(id: string, data: Record<string, any>) {
        return this.request<any>(`/patients/${id}`, { method: 'PATCH', body: data });
    }
    async deletePatient(id: string) {
        return this.request<void>(`/patients/${id}`, { method: 'DELETE' });
    }
    async searchPatients(q: string) {
        return this.request<any[]>(`/patients/search?q=${encodeURIComponent(q)}`);
    }
    async updateConsultationPatient(consultationId: string, patientId: string | null) {
        return this.request<any>(`/consultations/${consultationId}/patient`, {
            method: 'PUT',
            body: { patientId },
        });
    }
    async regeneratePatientSummary(id: string) {
        return this.request<string>(`/patients/${id}/summary`, { method: 'POST' });
    }
    async listDocumentTemplates(params?: {
        search?: string;
    }) {
        return documentTemplatesApi.list(params ? { search: params.search } : undefined);
    }
    async createDocumentTemplate(data: {
        name: string;
        description?: string;
        prompt: string;
        isActive?: boolean;
    }) {
        return documentTemplatesApi.create(data);
    }
    async getDocumentDownloadUrl(documentId: string) {
        return this.request<{
            url: string;
        }>(`/documents/${documentId}/download`);
    }
    async analyzeDocumentAlerts(consultationId: string) {
        return this.request<{
            alerts: DocumentAlertsResult;
        }>(`/consultations/${consultationId}/analyze-alerts`, { method: 'POST' });
    }
    async dismissDocumentAlert(consultationId: string, documentId: string, alertId: string) {
        return this.request<{
            success: boolean;
        }>(`/consultations/${consultationId}/dismiss-alert`, {
            method: 'PATCH',
            body: { documentId, alertId }
        });
    }
    async getBillingStatus() {
        return this.request<BillingStatusResponse>('/billing/status');
    }
    async createCheckoutSession(data: {
        returnUrl: string;
        interval?: 'MONTHLY' | 'YEARLY';
    }) {
        return this.request<{
            url: string;
            sessionId?: string;
        }>('/billing/checkout', {
            method: 'POST',
            body: data,
        });
    }
    async createPortalSession(data: {
        returnUrl: string;
    }) {
        return this.request<{
            url: string;
        }>('/billing/portal', {
            method: 'POST',
            body: data,
        });
    }
    async changeBillingInterval(data: {
        interval: 'MONTHLY' | 'YEARLY';
    }) {
        return this.request<{
            success: boolean;
            scheduled: boolean;
            effectiveAt?: string;
        }>('/billing/interval', {
            method: 'POST',
            body: data,
        });
    }
    async getReferralData(): Promise<MyReferralData> {
        return this.request<MyReferralData>('/referral/me');
    }
    async claimReferral(code: string): Promise<void> {
        await this.request<void>('/referral/claim', {
            method: 'POST',
            body: { code },
        });
    }
    async getNotifications(): Promise<Notification[]> {
        return this.request<Notification[]>('/notifications');
    }
    async getUnreadCount(): Promise<number> {
        return this.request<number>('/notifications/unread-count');
    }
    async markNotificationRead(id: string): Promise<void> {
        await this.request<void>(`/notifications/${id}/read`, {
            method: 'PATCH',
        });
    }
    async markAllNotificationsRead(): Promise<void> {
        await this.request<void>('/notifications/read-all', {
            method: 'PATCH',
        });
    }
    async getAdminOverview(params: {
        startDate?: string;
        endDate?: string;
    }) {
        const query = new URLSearchParams();
        if (params.startDate)
            query.set('startDate', params.startDate);
        if (params.endDate)
            query.set('endDate', params.endDate);
        const qs = query.toString();
        return this.request<AdminOverview>(`/admin/overview${qs ? `?${qs}` : ''}`);
    }
    async getAdminAiUsage(params: {
        startDate?: string;
        endDate?: string;
    }) {
        const query = new URLSearchParams();
        if (params.startDate)
            query.set('startDate', params.startDate);
        if (params.endDate)
            query.set('endDate', params.endDate);
        const qs = query.toString();
        return this.request<AdminAiUsage>(`/admin/ai-usage${qs ? `?${qs}` : ''}`);
    }
    async getAdminLeads(params: {
        search?: string;
        status?: string;
        specialty?: string;
        consultationsRange?: string;
        page?: number;
        pageSize?: number;
        sortBy?: string;
        sortOrder?: string;
    }) {
        const query = new URLSearchParams();
        for (const [key, value] of Object.entries(params)) {
            if (value !== undefined && value !== '')
                query.set(key, String(value));
        }
        const qs = query.toString();
        return this.request<AdminLeadsResponse>(`/admin/leads${qs ? `?${qs}` : ''}`);
    }
    async getAdminSpecialties() {
        return this.request<string[]>('/admin/leads/specialties');
    }
    async getAdminPricing() {
        return this.request<AiModelPricing[]>('/admin/pricing');
    }
    async createAdminPricing(body: {
        provider: string;
        model: string;
        inputPricePer1MTokens: number;
        outputPricePer1MTokens: number;
        audioInputPricePer1MTokens?: number | null;
        supportsAudio?: boolean;
    }) {
        return this.request<AiModelPricing>('/admin/pricing', { method: 'POST', body });
    }
    async updateAdminPricing(id: string, body: {
        inputPricePer1MTokens?: number;
        outputPricePer1MTokens?: number;
        audioInputPricePer1MTokens?: number | null;
        supportsAudio?: boolean;
        isActive?: boolean;
    }) {
        return this.request<AiModelPricing>(`/admin/pricing/${id}`, { method: 'PATCH', body });
    }
    async deleteAdminPricing(id: string) {
        return this.request<void>(`/admin/pricing/${id}`, { method: 'DELETE' });
    }
    async getAdminUnknownModels() {
        return this.request<UnknownModel[]>('/admin/pricing/unknown-models');
    }
    async backfillAdminCosts() {
        return this.request<{
            updated: number;
        }>('/admin/pricing/backfill', { method: 'POST' });
    }
    async grantComplimentary(userId: string, body: {
        expiresAt?: string;
        reason?: string;
    }) {
        return this.request<{
            success: boolean;
            userId: string;
            expiresAt: string | null;
        }>(`/admin/users/${userId}/complimentary`, { method: 'POST', body });
    }
    async revokeComplimentary(userId: string) {
        return this.request<{
            success: boolean;
            userId: string;
        }>(`/admin/users/${userId}/complimentary`, { method: 'DELETE' });
    }
    async requestAccountDeletion(data: {
        confirmEmail: string;
        reason?: string;
    }) {
        return this.request<{
            scheduledAt: string;
            billingSyncPending?: boolean;
        }>('/user/me', { method: 'DELETE', body: data });
    }
    async cancelAccountDeletion() {
        return this.request<{
            success: true;
            subscriptionPermanentlyLost?: boolean;
        }>('/user/me/cancel-deletion', { method: 'POST' });
    }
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
export type { TrialPhase, BillingInterval, PlanStatus, BillingStatusResponse };
export class ApiError extends Error {
    status: number;
    data: any;
    code?: string;
    constructor(message: string, status: number, data: any) {
        super(message);
        this.status = status;
        this.data = data;
        this.code = data?.code ?? data?.error?.code ?? data?.message?.code;
    }
    isSubscriptionBlocked(): boolean {
        return (this.status === 403 &&
            (this.code === 'SUBSCRIPTION_BLOCKED' ||
                this.data?.code === 'SUBSCRIPTION_BLOCKED' ||
                this.data?.error?.code === 'SUBSCRIPTION_BLOCKED' ||
                this.data?.message?.code === 'SUBSCRIPTION_BLOCKED'));
    }
}
let subscriptionBlockedCallback: (() => void) | null = null;
export function onSubscriptionBlocked(callback: () => void): () => void {
    subscriptionBlockedCallback = callback;
    return () => {
        subscriptionBlockedCallback = null;
    };
}
export function triggerSubscriptionBlocked(): void {
    if (subscriptionBlockedCallback) {
        subscriptionBlockedCallback();
    }
}
export const api = new ApiClient(API_URL);
