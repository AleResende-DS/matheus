"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
export function useAdminOverview(params: {
    startDate?: string;
    endDate?: string;
} = {}) {
    return useQuery({
        queryKey: queryKeys.admin.overview(params.startDate ?? '', params.endDate ?? ''),
        queryFn: () => api.getAdminOverview(params),
    });
}
export function useAdminAiUsage(params: {
    startDate?: string;
    endDate?: string;
} = {}) {
    return useQuery({
        queryKey: queryKeys.admin.aiUsage(params.startDate ?? '', params.endDate ?? ''),
        queryFn: () => api.getAdminAiUsage(params),
    });
}
export function useAdminLeads(params: {
    search?: string;
    status?: string;
    specialty?: string;
    consultationsRange?: string;
    page?: number;
    pageSize?: number;
    sortBy?: string;
    sortOrder?: string;
} = {}) {
    return useQuery({
        queryKey: queryKeys.admin.leads(params as Record<string, string | number | undefined>),
        queryFn: () => api.getAdminLeads(params),
    });
}
export function useAdminSpecialties() {
    return useQuery({
        queryKey: queryKeys.admin.specialties(),
        queryFn: () => api.getAdminSpecialties(),
    });
}
export function useAdminPricing() {
    return useQuery({
        queryKey: queryKeys.admin.pricing(),
        queryFn: () => api.getAdminPricing(),
    });
}
export function useAdminUnknownModels() {
    return useQuery({
        queryKey: queryKeys.admin.unknownModels(),
        queryFn: () => api.getAdminUnknownModels(),
    });
}
export function useCreatePricing() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (body: {
            provider: string;
            model: string;
            inputPricePer1MTokens: number;
            outputPricePer1MTokens: number;
            audioInputPricePer1MTokens?: number | null;
            supportsAudio?: boolean;
        }) => api.createAdminPricing(body),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: queryKeys.admin.pricing() });
            queryClient.invalidateQueries({ queryKey: queryKeys.admin.unknownModels() });
        },
    });
}
export function useUpdatePricing() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, body, }: {
            id: string;
            body: {
                inputPricePer1MTokens?: number;
                outputPricePer1MTokens?: number;
                audioInputPricePer1MTokens?: number | null;
                supportsAudio?: boolean;
                isActive?: boolean;
            };
        }) => api.updateAdminPricing(id, body),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: queryKeys.admin.pricing() });
        },
    });
}
export function useDeletePricing() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => api.deleteAdminPricing(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: queryKeys.admin.pricing() });
            queryClient.invalidateQueries({ queryKey: queryKeys.admin.unknownModels() });
        },
    });
}
export function useBackfillCosts() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: () => api.backfillAdminCosts(),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
        },
    });
}
