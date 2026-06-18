"use client";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth-context";
import { api } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
export type PatientsSidebarItem = {
    id: string;
    name: string;
    birthDate: string | null;
    consultationCount: number;
};
export function usePatientsSidebar(options?: {
    enabled?: boolean;
}) {
    const enabled = options?.enabled ?? true;
    const { isAuthenticated } = useAuth();
    const isReady = enabled && isAuthenticated;
    const { data, isLoading } = useQuery({
        queryKey: queryKeys.patients.sidebar(),
        queryFn: () => api.getPatients({
            page: 1,
            pageSize: 30,
        }),
        enabled: isReady,
        select: (res: any) => {
            return (res?.data ?? []).map((p: any) => ({
                id: p.id,
                name: p.name,
                birthDate: p.birthDate ?? null,
                consultationCount: p._count?.consultations ?? 0,
            })) as PatientsSidebarItem[];
        },
    });
    return {
        patients: data ?? [],
        isLoading,
    };
}
