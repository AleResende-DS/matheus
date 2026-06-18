import { api } from '../api';
import type { CreateTemplateDto, DocumentTemplate, DuplicateTemplateDto, ListTemplatesParams, UpdateTemplateDto, } from '@/types/document-template';
export interface GenerateTemplateResponse {
    name: string;
    prompt: string;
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
        };
    };
}
export interface FormatTemplateResponse {
    content: string;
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
        };
    };
}
export interface RefineTemplateResponse {
    name: string;
    prompt: string;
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
        };
    };
}
export const documentTemplatesApi = {
    list: async (params?: ListTemplatesParams) => {
        const query = params && Object.keys(params).length
            ? new URLSearchParams(Object.entries(params)
                .filter(([, value]) => value !== undefined && value !== null && value !== '')
                .map(([key, value]) => [key, String(value)])).toString()
            : '';
        const data = await api.request<DocumentTemplate[]>(`/document-templates${query ? `?${query}` : ''}`);
        return data;
    },
    getById: async (id: string) => {
        return api.request<DocumentTemplate>(`/document-templates/${id}`);
    },
    create: async (data: CreateTemplateDto) => {
        return api.request<DocumentTemplate>('/document-templates', {
            method: 'POST',
            body: data,
        });
    },
    update: async (id: string, data: UpdateTemplateDto) => {
        return api.request<DocumentTemplate>(`/document-templates/${id}`, {
            method: 'PATCH',
            body: data,
        });
    },
    delete: async (id: string) => {
        await api.request(`/document-templates/${id}`, { method: 'DELETE' });
    },
    toggle: async (id: string, isActive: boolean) => {
        return api.request<DocumentTemplate>(`/document-templates/${id}/toggle`, {
            method: 'PATCH',
            body: { isActive },
        });
    },
    duplicate: async (id: string, data?: DuplicateTemplateDto) => {
        return api.request<DocumentTemplate>(`/document-templates/${id}/duplicate`, {
            method: 'POST',
            body: data || {},
        });
    },
    generateWithAI: async (description: string): Promise<GenerateTemplateResponse> => {
        return api.request<GenerateTemplateResponse>('/ai/generate-template', {
            method: 'POST',
            body: { description },
        });
    },
    formatWithAI: async (content: string): Promise<FormatTemplateResponse> => {
        return api.request<FormatTemplateResponse>('/ai/format-template', {
            method: 'POST',
            body: { content },
        });
    },
    refineWithAI: async (currentName: string, currentPrompt: string, instruction: string): Promise<RefineTemplateResponse> => {
        return api.request<RefineTemplateResponse>('/ai/refine-template', {
            method: 'POST',
            body: { currentName, currentPrompt, instruction },
        });
    },
};
