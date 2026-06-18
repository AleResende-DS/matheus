"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowRight, Clock, FileText, Loader2, Plus, Settings, User } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, } from "@/components/ui/tooltip";
import { useConsultationsSidebar } from "@/hooks/use-consultations-sidebar";
import { usePatientsSidebar } from "@/hooks/use-patients-sidebar";
import { PatientQuickCreateModal } from "@/components/patients/patient-quick-create-modal";
import { PatientSelectModal } from "@/components/patients/patient-select-modal";
import { api } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import { cn } from "@/lib/utils";
import { useBillingSafe } from "@/contexts/billing-context";
interface SecondarySidebarProps {
    widthPx: number;
    isCollapsed: boolean;
}
type ShortcutItem = {
    title: string;
    description?: string;
    href: string;
    icon: React.ElementType;
};
function formatTime(datetime: string) {
    return new Date(datetime).toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
    });
}
function calculateAge(birthDate: string | null): number | null {
    if (!birthDate)
        return null;
    const birth = new Date(birthDate);
    const now = new Date();
    let age = now.getFullYear() - birth.getFullYear();
    const m = now.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < birth.getDate()))
        age--;
    return age;
}
export function SecondarySidebar({ widthPx, isCollapsed, }: SecondarySidebarProps) {
    const pathname = usePathname();
    const router = useRouter();
    const queryClient = useQueryClient();
    const [isCreating, setIsCreating] = useState(false);
    const [showPatientSelect, setShowPatientSelect] = useState(false);
    const [showQuickCreate, setShowQuickCreate] = useState(false);
    const { refetch: refetchBilling } = useBillingSafe();
    const handlePatientSelectedForConsultation = async (patientId?: string) => {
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
            toast.error(error?.message || "Não foi possível criar a consulta.");
        }
        finally {
            setIsCreating(false);
        }
    };
    const handlePatientCreated = (patientId: string) => {
        setShowQuickCreate(false);
        queryClient.invalidateQueries({ queryKey: queryKeys.patients.sidebar() });
        queryClient.invalidateQueries({ queryKey: queryKeys.patients.all });
        router.push(`/patients/${patientId}`);
    };
    const shortcuts: ShortcutItem[] = useMemo(() => {
        const items: ShortcutItem[] = [];
        if (pathname?.startsWith("/settings")) {
            items.push({
                title: "Geral",
                href: "/settings",
                icon: Settings,
            });
        }
        return items;
    }, [pathname]);
    const showConsultations = Boolean(pathname?.startsWith("/consultations") || pathname === "/dashboard");
    const showPatients = Boolean(pathname?.startsWith("/patients"));
    const { groups, isLoading: isConsultationsLoading } = useConsultationsSidebar({
        enabled: showConsultations && !isCollapsed,
    });
    const { patients, isLoading: isPatientsLoading } = usePatientsSidebar({
        enabled: showPatients && !isCollapsed,
    });
    return (<div className={cn("flex flex-col overflow-hidden transition-opacity duration-200 ease-in-out", isCollapsed ? "opacity-0 pointer-events-none" : "opacity-100")} style={{ width: widthPx, minWidth: widthPx }} aria-label="Painel contextual">
      
      <div className="px-4 pt-5 pb-3">
        <div className="flex items-center gap-3 flex-1">
          <Logo size="lg" showText={false}/>
          <div className="min-w-0 flex-1">
            <p className="text-xl font-bold tracking-tight text-foreground leading-tight">
              Your<span className="text-primary">Brand</span>
            </p>
          </div>
        </div>
      </div>

      <Separator className="opacity-60"/>

      
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5 min-h-0">

        {showConsultations && (<div className="space-y-4">
            
            <Button onClick={() => setShowPatientSelect(true)} disabled={isCreating} className="w-full gap-2 h-9 text-sm">
              {isCreating ? (<Loader2 className="h-3.5 w-3.5 animate-spin"/>) : (<Plus className="h-3.5 w-3.5"/>)}
              Nova consulta
            </Button>

            {isConsultationsLoading ? (<div className="space-y-1.5">
                {Array.from({ length: 5 }).map((_, idx) => (<div key={idx} className="h-[40px] rounded-md bg-muted/40 animate-pulse"/>))}
              </div>) : groups.length === 0 ? (<p className="text-xs text-muted-foreground px-1 leading-relaxed">
                Nenhuma consulta encontrada.
              </p>) : (<>
                {groups.map((group) => (<div key={group.dayLabel} className="space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground px-1">
                      {group.dayLabel}
                    </p>
                    <div className="space-y-0.5">
                      {group.items.map((item) => {
                        const href = `/consultations/${item.id}`;
                        const active = pathname === href;
                        return (<Button key={item.id} asChild variant={active ? "secondary" : "ghost"} className={cn("group relative w-full justify-start gap-2.5 h-auto px-3 py-1.5 items-center rounded-md transition-all duration-150", active
                                ? "bg-background border border-border shadow-sm text-foreground"
                                : "text-muted-foreground hover:text-foreground hover:bg-foreground/[0.08] active:scale-[0.98] before:absolute before:left-0 before:top-1/2 before:h-0 before:w-[2px] before:-translate-y-1/2 before:rounded-r-full before:bg-primary/60 before:transition-all before:duration-150 hover:before:h-4")}>
                            <Link href={href}>
                              <Clock className={cn("h-3.5 w-3.5 shrink-0 transition-colors", active ? "text-foreground" : "text-muted-foreground group-hover:text-foreground")}/>
                              <div className="min-w-0 flex-1 py-0.5">
                                <p className={cn("text-sm font-medium truncate transition-colors", active ? "text-foreground" : "text-muted-foreground group-hover:text-foreground")}>
                                  {item.label}
                                </p>
                                <p className={cn("text-xs leading-snug transition-colors", active ? "text-foreground/60" : "text-muted-foreground/70 group-hover:text-foreground/70")}>
                                  {formatTime(item.startTimeIso)}
                                </p>
                              </div>
                            </Link>
                          </Button>);
                    })}
                    </div>
                  </div>))}

                <Button asChild variant="ghost" className="group w-full justify-between gap-2 h-8 px-3 text-xs text-muted-foreground hover:text-foreground hover:bg-foreground/[0.06] rounded-md transition-all duration-150 active:scale-[0.98]">
                  <Link href="/consultations">
                    <span>Ver todas</span>
                    <ArrowRight className="h-3 w-3 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"/>
                  </Link>
                </Button>
              </>)}
          </div>)}

        {showPatients && (<div className="space-y-4">
            
            <Button onClick={() => setShowQuickCreate(true)} className="w-full gap-2 h-9 text-sm">
              <Plus className="h-3.5 w-3.5"/>
              Novo paciente
            </Button>

            {isPatientsLoading ? (<div className="space-y-1.5">
                {Array.from({ length: 5 }).map((_, idx) => (<div key={idx} className="h-[40px] rounded-md bg-muted/40 animate-pulse"/>))}
              </div>) : patients.length === 0 ? (<p className="text-xs text-muted-foreground px-1 leading-relaxed">
                Nenhum paciente cadastrado.
              </p>) : (<>
                <div className="space-y-0.5">
                  {patients.map((patient) => {
                    const href = `/patients/${patient.id}`;
                    const active = pathname === href || pathname?.startsWith(`${href}/`);
                    return (<Button key={patient.id} asChild variant={active ? "secondary" : "ghost"} className={cn("group relative w-full justify-start gap-2.5 h-auto px-3 py-1.5 items-center rounded-md transition-all duration-150", active
                            ? "bg-background border border-border shadow-sm text-foreground"
                            : "text-muted-foreground hover:text-foreground hover:bg-foreground/[0.08] active:scale-[0.98] before:absolute before:left-0 before:top-1/2 before:h-0 before:w-[2px] before:-translate-y-1/2 before:rounded-r-full before:bg-primary/60 before:transition-all before:duration-150 hover:before:h-4")}>
                        <Link href={href}>
                          <User className={cn("h-3.5 w-3.5 shrink-0 transition-colors", active ? "text-foreground" : "text-muted-foreground group-hover:text-foreground")}/>
                          <div className="min-w-0 flex-1 py-0.5">
                            <p className={cn("text-sm font-medium truncate transition-colors", active ? "text-foreground" : "text-muted-foreground group-hover:text-foreground")}>
                              {patient.name}
                            </p>
                            <p className={cn("flex items-center gap-2 text-xs leading-snug transition-colors", active ? "text-foreground/60" : "text-muted-foreground/70 group-hover:text-foreground/70")}>
                              {calculateAge(patient.birthDate) !== null && (<span>{calculateAge(patient.birthDate)} anos</span>)}
                              <TooltipProvider delayDuration={0}>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <span className="inline-flex items-center gap-0.5">
                                      <FileText className="h-3 w-3"/>
                                      {patient.consultationCount}
                                    </span>
                                  </TooltipTrigger>
                                  <TooltipContent side="right">
                                    {patient.consultationCount === 1
                            ? "1 consulta"
                            : `${patient.consultationCount} consultas`}
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            </p>
                          </div>
                        </Link>
                      </Button>);
                })}
                </div>

                <Button asChild variant="ghost" className="group w-full justify-between gap-2 h-8 px-3 text-xs text-muted-foreground hover:text-foreground hover:bg-foreground/[0.06] rounded-md transition-all duration-150 active:scale-[0.98]">
                  <Link href="/patients">
                    <span>Ver todos</span>
                    <ArrowRight className="h-3 w-3 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"/>
                  </Link>
                </Button>
              </>)}
          </div>)}

        {shortcuts.length > 0 && (<div className="space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground px-1">
              Atalhos
            </p>
            <div className="space-y-1.5">
              {shortcuts.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href ||
                    (pathname?.startsWith(`${item.href}/`) ?? false);
                return (<Button key={item.href} asChild variant={active ? "secondary" : "ghost"} className={cn("group relative w-full justify-start gap-3 h-10 px-3 rounded-lg transition-all duration-150", active
                        ? "bg-background border border-border shadow-sm"
                        : "hover:bg-foreground/[0.08] active:scale-[0.98] before:absolute before:left-0 before:top-1/2 before:h-0 before:w-[2px] before:-translate-y-1/2 before:rounded-r-full before:bg-primary/60 before:transition-all before:duration-150 hover:before:h-5")}>
                    <Link href={item.href}>
                      <Icon className="h-4 w-4 shrink-0"/>
                      <span className="flex-1 text-left">{item.title}</span>
                    </Link>
                  </Button>);
            })}
            </div>
          </div>)}
      </div>

      <PatientSelectModal open={showPatientSelect} onOpenChange={setShowPatientSelect} onSelect={handlePatientSelectedForConsultation}/>

      <PatientQuickCreateModal open={showQuickCreate} onOpenChange={setShowQuickCreate} onCreated={handlePatientCreated}/>
    </div>);
}
