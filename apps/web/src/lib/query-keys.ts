export const queryKeys = {
    patients: {
        all: ['patients'] as const,
        list: (params?: Record<string, any>) => ['patients', 'list', params] as const,
        detail: (id: string) => ['patients', 'detail', id] as const,
        search: (q: string) => ['patients', 'search', q] as const,
        sidebar: () => ['patients', 'sidebar'] as const,
    },
    consultations: {
        all: ['consultations'] as const,
        sidebar: () => ['consultations', 'sidebar'] as const,
    },
    dashboard: {
        all: ['dashboard'] as const,
        stats: (start: string, end: string, today: string) => ['dashboard', 'stats', start, end, today] as const,
        recent: (limit: number) => ['dashboard', 'recent', limit] as const,
    },
    admin: {
        all: ['admin'] as const,
        overview: (startDate: string, endDate: string) => ['admin', 'overview', startDate, endDate] as const,
        aiUsage: (startDate: string, endDate: string) => ['admin', 'ai-usage', startDate, endDate] as const,
        leads: (params: Record<string, string | number | undefined>) => ['admin', 'leads', params] as const,
        specialties: () => ['admin', 'specialties'] as const,
        pricing: () => ['admin', 'pricing'] as const,
        unknownModels: () => ['admin', 'unknown-models'] as const,
    },
};
