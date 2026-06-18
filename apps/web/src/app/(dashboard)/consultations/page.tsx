"use client";
import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { differenceInCalendarDays } from "date-fns";
import { ChevronLeft, ChevronRight, FileText, Loader2, Plus, Stethoscope, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import { useBillingSafe } from "@/contexts/billing-context";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ConsultationFilters, type ConsultationFiltersValue } from "@/components/consultations/consultation-filters";
import { ConsultationOrder, type ConsultationOrderValue } from "@/components/consultations/consultation-order";
import { ConsultationCard, type ConsultationListItem } from "@/components/consultations/consultation-card";
import { DaySection } from "@/components/consultations/day-section";
import { PageContentCardBody, PageContentCardFooter, PageContentCardHeader, } from "@/components/layout/PageContentCard";
import { PatientSelectModal } from '@/components/patients/patient-select-modal';
function toLocalDayKey(date: Date): string {
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const dd = String(date.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
}
function capitalizeFirstLetter(input: string): string {
    if (!input)
        return input;
    return input.charAt(0).toUpperCase() + input.slice(1);
}
function formatDayLabel(date: Date): string {
    const diff = differenceInCalendarDays(date, new Date());
    if (diff === 0)
        return "Hoje";
    if (diff === 1)
        return "Amanhã";
    if (diff === -1)
        return "Ontem";
    if (diff === 2)
        return "Depois de amanhã";
    if (diff === -2)
        return "Anteontem";
    return capitalizeFirstLetter(date.toLocaleDateString("pt-BR", {
        weekday: "long",
        day: "2-digit",
        month: "2-digit",
    }));
}
export default function ConsultationsPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const queryClient = useQueryClient();
    const { refetch: refetchBilling } = useBillingSafe();
    const [consultations, setConsultations] = useState<ConsultationListItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isCreating, setIsCreating] = useState(false);
    const [search, setSearch] = useState("");
    const [filters, setFilters] = useState<ConsultationFiltersValue>(() => ({
        start: "",
        end: "",
        showCompleted: true,
        noDocuments: searchParams?.get("noDocuments") === "true",
    }));
    const [order, setOrder] = useState<ConsultationOrderValue>("newest");
    const [pagination, setPagination] = useState({
        page: 1,
        pageSize: 25,
        total: 0,
        totalPages: 0,
    });
    const [showPatientSelect, setShowPatientSelect] = useState(false);
    const [favoriteLoadingId, setFavoriteLoadingId] = useState<string | null>(null);
    const [ignoreLoadingId, setIgnoreLoadingId] = useState<string | null>(null);
    const loadConsultations = async () => {
        setIsLoading(true);
        try {
            const params: any = {
                page: pagination.page,
                pageSize: pagination.pageSize,
                order,
            };
            const trimmedSearch = search.trim();
            if (trimmedSearch)
                params.search = trimmedSearch;
            if (filters.showCompleted)
                params.showCompleted = 'true';
            if (filters.start)
                params.start = filters.start;
            if (filters.end)
                params.end = filters.end;
            if (filters.noDocuments)
                params.noDocuments = true;
            const response = await api.getConsultations(params);
            setConsultations(response?.data || []);
            setPagination((prev) => ({
                page: response?.pagination?.page ?? prev.page,
                pageSize: response?.pagination?.pageSize ?? prev.pageSize,
                total: response?.pagination?.total ?? prev.total,
                totalPages: response?.pagination?.totalPages ?? prev.totalPages,
            }));
        }
        catch (error: any) {
            console.error("Error loading consultations:", error);
            setConsultations([]);
            toast.error(error?.message || "Erro ao carregar consultas");
        }
        finally {
            setIsLoading(false);
        }
    };
    useEffect(() => {
        loadConsultations();
    }, [pagination.page, pagination.pageSize, search, filters.showCompleted, filters.start, filters.end, filters.noDocuments, order]);
    const daySections = useMemo(() => {
        const map = new Map<string, {
            key: string;
            date: Date;
            label: string;
            items: ConsultationListItem[];
        }>();
        consultations.forEach((c) => {
            const baseDate = new Date(c.createdAt);
            const key = toLocalDayKey(baseDate);
            const existing = map.get(key);
            if (existing) {
                existing.items.push(c);
                return;
            }
            map.set(key, { key, date: baseDate, label: formatDayLabel(baseDate), items: [c] });
        });
        return Array.from(map.values());
    }, [consultations]);
    const handleSearchChange = (value: string) => {
        setSearch(value);
        setPagination((prev) => ({ ...prev, page: 1 }));
    };
    const handleFiltersChange = (value: ConsultationFiltersValue) => {
        setFilters(value);
        setPagination((prev) => ({ ...prev, page: 1 }));
    };
    const clearNoDocumentsFilter = () => {
        setFilters((prev) => ({ ...prev, noDocuments: false }));
        setPagination((prev) => ({ ...prev, page: 1 }));
        const params = new URLSearchParams(searchParams?.toString() ?? "");
        params.delete("noDocuments");
        router.replace(`/consultations${params.size > 0 ? `?${params}` : ""}`);
    };
    const handleOrderChange = (value: ConsultationOrderValue) => {
        setOrder(value);
        setPagination((prev) => ({ ...prev, page: 1 }));
    };
    const handlePageSizeChange = (value: string) => {
        setPagination((prev) => ({ ...prev, page: 1, pageSize: Number(value) }));
    };
    const handlePageChange = (direction: "next" | "prev") => {
        setPagination((prev) => {
            const nextPage = direction === "next" ? prev.page + 1 : prev.page - 1;
            const clampedPage = Math.min(Math.max(nextPage, 1), prev.totalPages || nextPage);
            return { ...prev, page: clampedPage };
        });
    };
    const handleNewConsultation = () => {
        setShowPatientSelect(true);
    };
    const handlePatientSelected = async (patientId?: string) => {
        setShowPatientSelect(false);
        setIsCreating(true);
        try {
            const consultation = await api.createConsultation(patientId);
            queryClient.invalidateQueries({ queryKey: queryKeys.consultations.sidebar() });
            queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
            refetchBilling();
            router.push(`/consultations/${consultation.id}`);
        }
        catch (error: any) {
            console.error("Error creating consultation:", error);
            toast.error(error?.message || "Não foi possível criar a consulta.");
            setIsCreating(false);
        }
    };
    const handleAction = (consultation: ConsultationListItem) => {
        router.push(`/consultations/${consultation.id}`);
    };
    const handleIgnore = async (consultation: ConsultationListItem) => {
        setIgnoreLoadingId(consultation.id);
        setConsultations((prev) => prev.filter((c) => c.id !== consultation.id));
        try {
            await api.toggleConsultationSecurityIgnore(consultation.id);
        }
        catch (error: any) {
            console.error("Error ignoring consultation:", error);
            setConsultations((prev) => [consultation, ...prev]);
            toast.error(error?.message || "Erro ao ignorar consulta");
        }
        finally {
            setIgnoreLoadingId(null);
        }
    };
    const handleToggleFavorite = async (consultation: ConsultationListItem) => {
        setFavoriteLoadingId(consultation.id);
        const previous = Boolean(consultation.isFavorite);
        setConsultations((prev) => prev.map((c) => (c.id === consultation.id ? { ...c, isFavorite: !previous } : c)));
        try {
            const result = await api.toggleConsultationFavorite(consultation.id);
            setConsultations((prev) => prev.map((c) => (c.id === consultation.id ? { ...c, isFavorite: result.isFavorite } : c)));
            if (order === "favorites") {
                await loadConsultations();
            }
        }
        catch (error: any) {
            console.error("Error toggling favorite:", error);
            setConsultations((prev) => prev.map((c) => (c.id === consultation.id ? { ...c, isFavorite: previous } : c)));
            toast.error(error?.message || "Erro ao atualizar favorito");
        }
        finally {
            setFavoriteLoadingId(null);
        }
    };
    return (<>
      
      <PageContentCardHeader>
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold leading-tight">Consultas</h1>
          <p className="truncate text-sm text-muted-foreground">
            {daySections.reduce((total, section) => total + section.items.length, 0)} de {pagination.total} no total
          </p>
        </div>

        <Button onClick={handleNewConsultation} disabled={isCreating} className="gap-2 shrink-0">
          {isCreating ? <Loader2 className="h-4 w-4 animate-spin"/> : <Plus className="h-4 w-4"/>}
          Nova Consulta
        </Button>
      </PageContentCardHeader>

      
      <PageContentCardBody>
        <div className="h-full overflow-y-auto">
          
          <div className="sticky top-0 z-10 border-b bg-card/95 backdrop-blur">
            <div className="mx-auto w-full max-w-[780px] px-4 py-4 space-y-2">
              {filters.noDocuments && (<div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-950/40 dark:text-amber-400">
                    <FileText className="h-3 w-3"/>
                    Sem documentos
                    <button type="button" onClick={clearNoDocumentsFilter} className="ml-0.5 rounded-full p-0.5 hover:bg-amber-200 dark:hover:bg-amber-800" aria-label="Remover filtro">
                      <X className="h-3 w-3"/>
                    </button>
                  </span>
                </div>)}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <ConsultationFilters search={search} onSearchChange={handleSearchChange} value={filters} onChange={handleFiltersChange}/>
                <ConsultationOrder value={order} onChange={handleOrderChange}/>
              </div>
            </div>
          </div>

          
          <div className="mx-auto w-full max-w-[780px] px-4 py-4">
            {isLoading ? (<div className="flex items-center justify-center py-16">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary/30 border-t-primary"/>
              </div>) : consultations.length === 0 ? (<div className="flex flex-col items-center justify-center py-16 text-center">
                <Stethoscope className="mb-4 h-12 w-12 text-muted-foreground"/>
                <h3 className="text-lg font-medium">Nenhuma consulta encontrada</h3>
                <p className="text-muted-foreground">
                  {search || filters.start || filters.end || filters.noDocuments
                ? filters.noDocuments && !search && !filters.start && !filters.end
                    ? "Todas as consultas já têm documentos gerados"
                    : "Tente ajustar os filtros"
                : "Clique em \"Nova Consulta\" para começar"}
                </p>
              </div>) : (<div className="space-y-6">
                {daySections.map((section) => (<DaySection key={section.key} label={section.label}>
                    {section.items.map((c) => (<ConsultationCard key={c.id} consultation={c} isFavoriteLoading={favoriteLoadingId === c.id} isIgnoreLoading={ignoreLoadingId === c.id} showIgnoreButton={filters.noDocuments === true} onOpen={() => router.push(`/consultations/${c.id}`)} onAction={handleAction} onToggleFavorite={handleToggleFavorite} onIgnore={handleIgnore}/>))}
                  </DaySection>))}
              </div>)}
          </div>
        </div>
      </PageContentCardBody>

      
      <PageContentCardFooter>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Itens por página</span>
            <Select value={String(pagination.pageSize)} onValueChange={handlePageSizeChange}>
              <SelectTrigger className="w-[110px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["10", "15", "25", "50", "100"].map((size) => (<SelectItem key={size} value={size}>
                    {size}
                  </SelectItem>))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <p className="text-sm text-muted-foreground">
              Página <span className="tabular-nums">{pagination.page}</span> de{" "}
              <span className="tabular-nums">{Math.max(1, pagination.totalPages || 0)}</span> •{" "}
              <span className="tabular-nums">{pagination.total}</span> consultas
            </p>

            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" disabled={pagination.page === 1} onClick={() => handlePageChange("prev")} aria-label="Página anterior">
                <ChevronLeft className="h-4 w-4"/>
              </Button>
              <div className="min-w-[32px] text-center text-sm tabular-nums">{pagination.page}</div>
              <Button variant="outline" size="icon" disabled={pagination.page === pagination.totalPages || pagination.totalPages === 0} onClick={() => handlePageChange("next")} aria-label="Próxima página">
                <ChevronRight className="h-4 w-4"/>
              </Button>
            </div>
          </div>
        </div>
      </PageContentCardFooter>

      <PatientSelectModal open={showPatientSelect} onOpenChange={setShowPatientSelect} onSelect={handlePatientSelected}/>
    </>);
}
