"use client";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth-context";
import { api } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
export type ConsultationsSidebarItem = {
    id: string;
    label: string;
    startTimeIso: string;
};
export type ConsultationsDayGroup = {
    dayLabel: string;
    items: ConsultationsSidebarItem[];
};
type ConsultationLike = {
    id?: string;
    title?: string | null;
    startedAt?: string | null;
    completedAt?: string | null;
    createdAt?: string | null;
};
function safeParseDate(value: string) {
    const dt = new Date(value);
    if (Number.isNaN(dt.getTime()))
        return null;
    return dt;
}
function normalizeConsultation(c: ConsultationLike): ConsultationsSidebarItem | null {
    if (!c?.id)
        return null;
    const startTimeIso = c.startedAt || c.createdAt || null;
    if (!startTimeIso)
        return null;
    return {
        id: c.id,
        label: c.title || "Consulta",
        startTimeIso,
    };
}
function capitalize(str: string) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}
function getDayLabel(dateIso: string): string {
    const date = safeParseDate(dateIso);
    if (!date)
        return "Data desconhecida";
    const today = new Date();
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const startOfDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const diffDays = Math.round((startOfToday.getTime() - startOfDate.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 0)
        return "Hoje";
    if (diffDays === 1)
        return "Ontem";
    if (diffDays < 7) {
        return capitalize(date.toLocaleDateString("pt-BR", { weekday: "long" }));
    }
    return date.toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "2-digit",
    });
}
function groupByDay(items: ConsultationsSidebarItem[]): ConsultationsDayGroup[] {
    const groups: Map<string, ConsultationsSidebarItem[]> = new Map();
    for (const item of items) {
        const label = getDayLabel(item.startTimeIso);
        if (!groups.has(label))
            groups.set(label, []);
        groups.get(label)!.push(item);
    }
    return Array.from(groups.entries()).map(([dayLabel, items]) => ({ dayLabel, items }));
}
export function useConsultationsSidebar(options?: {
    enabled?: boolean;
}) {
    const enabled = options?.enabled ?? true;
    const { isAuthenticated } = useAuth();
    const isReady = enabled && isAuthenticated;
    const { data, isLoading } = useQuery({
        queryKey: queryKeys.consultations.sidebar(),
        queryFn: () => api.getConsultations({
            page: 1,
            pageSize: 30,
            showCompleted: "true",
            order: "newest",
        }),
        enabled: isReady,
        select: (res: any) => {
            const items = (res?.data ?? [])
                .map((c: any) => normalizeConsultation(c))
                .filter(Boolean) as ConsultationsSidebarItem[];
            return groupByDay(items);
        },
    });
    return {
        groups: data ?? [],
        isLoading,
    };
}
