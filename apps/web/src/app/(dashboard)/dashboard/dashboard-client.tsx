"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { startOfMonth } from "date-fns";
import { useQuery } from "@tanstack/react-query";
import { Stethoscope, FileText, CalendarDays, Timer, ArrowRight, Mic, Clock, ShieldCheck, Type, ScanSearch, TrendingUp, Sparkles, } from "lucide-react";
import type { ConsultationStats, RecentConsultation } from "@yourbrand/shared";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { cn, getGreeting, formatDate, formatMinutes, formatAudioSeconds, formatProductiveWeekday, formatWords, formatRelativeDateTime, } from "@/lib/utils";
import { useAuth } from "@/contexts/auth-context";
import { api } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import { DashboardSkeleton } from "@/components/skeletons/dashboard-skeleton";
function CircularProgress({ value, size = 52, strokeWidth = 4, className, }: {
    value: number;
    size?: number;
    strokeWidth?: number;
    className?: string;
}) {
    const r = (size - strokeWidth) / 2;
    const circ = 2 * Math.PI * r;
    const dash = (value / 100) * circ;
    return (<svg width={size} height={size} className={cn("-rotate-90", className)}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={strokeWidth} className="text-muted/30"/>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeDasharray={`${dash} ${circ}`} className={value === 100 ? "text-green-500" : "text-primary"} style={{ transition: "stroke-dasharray 0.6s ease" }}/>
    </svg>);
}
function HighlightsStrip({ stats, prevStats, timeSavedMinutes, }: {
    stats: ConsultationStats;
    prevStats: ConsultationStats | undefined;
    timeSavedMinutes: number;
}) {
    const insights: {
        icon: React.ReactNode;
        text: string;
        color: string;
    }[] = [];
    if (prevStats && stats.total > prevStats.total) {
        const diff = stats.total - prevStats.total;
        insights.push({
            icon: <TrendingUp className="h-3 w-3"/>,
            text: `+${diff} consulta${diff > 1 ? "s" : ""} vs mês anterior`,
            color: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800",
        });
    }
    if (stats.mostProductiveDay) {
        insights.push({
            icon: <Sparkles className="h-3 w-3"/>,
            text: `Mais produtivo às ${formatProductiveWeekday(stats.mostProductiveDay.weekday)}s`,
            color: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800",
        });
    }
    if (timeSavedMinutes >= 60) {
        const hours = (timeSavedMinutes / 60).toFixed(1).replace(".", ",");
        insights.push({
            icon: <Timer className="h-3 w-3"/>,
            text: `≈ ${hours}h economizadas este mês`,
            color: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950 dark:text-sky-300 dark:border-sky-800",
        });
    }
    if (insights.length === 0)
        return null;
    return (<div className="flex flex-wrap gap-2">
      {insights.map((ins, i) => (<div key={i} className={cn("flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border shadow-sm", ins.color)}>
          {ins.icon}
          {ins.text}
        </div>))}
    </div>);
}
function SecurityCard({ stats }: {
    stats: ConsultationStats | undefined;
}) {
    const rate = stats?.securityRate ?? 0;
    const total = stats?.securityTotal ?? 0;
    const withDocs = stats?.consultationsWithDocsCount ?? 0;
    const isPerfect = rate === 100;
    return (<Card className={cn(isPerfect ? "border-green-500/30 bg-green-500/5" : "border-primary/20 bg-primary/5")}>
      <CardHeader className="flex flex-row items-center justify-between pb-2 pt-4 px-4">
        <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
          Segurança Jurídica
        </CardTitle>
        <ShieldCheck className={cn("h-3.5 w-3.5", isPerfect ? "text-green-500" : "text-primary")}/>
      </CardHeader>
      <CardContent className="px-4 pb-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <p className={cn("text-2xl font-bold", isPerfect ? "text-green-600 dark:text-green-400" : "text-primary")}>
              {rate}%
            </p>
            {total > 0 && (<p className="text-xs text-muted-foreground">{withDocs} / {total} consultas</p>)}
            {isPerfect ? (<p className="text-xs font-medium text-green-600 dark:text-green-400">Cobertura total</p>) : (<Link href="/consultations?noDocuments=true" className="flex items-center gap-0.5 text-xs text-muted-foreground hover:text-foreground transition-colors">
                Veja quais <ArrowRight className="h-3 w-3"/>
              </Link>)}
          </div>
          <div className="relative flex items-center justify-center">
            <CircularProgress value={rate} size={68} strokeWidth={7}/>
            <span className={cn("absolute text-xs font-bold", isPerfect ? "text-green-500" : "text-primary")}>
              {rate}%
            </span>
          </div>
        </div>
      </CardContent>
    </Card>);
}
function AlertsCard({ stats }: {
    stats: ConsultationStats | undefined;
}) {
    const total = stats?.totalAlerts ?? 0;
    const critical = stats?.criticalAlerts ?? 0;
    const high = stats?.highAlerts ?? 0;
    const medium = stats?.mediumAlerts ?? 0;
    const low = stats?.lowAlerts ?? 0;
    const segments = [
        { label: "crítica", count: critical, bar: "bg-rose-400", dot: "bg-rose-400" },
        { label: "alta", count: high, bar: "bg-amber-400", dot: "bg-amber-400" },
        { label: "média", count: medium, bar: "bg-sky-400", dot: "bg-sky-400" },
        { label: "baixa", count: low, bar: "bg-emerald-400", dot: "bg-emerald-400" },
    ].filter((s) => s.count > 0);
    return (<Card className="border-primary/20 bg-primary/5">
      <CardHeader className="flex flex-row items-center justify-between pb-2 pt-4 px-4">
        <div>
          <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Análises YourBrand
          </CardTitle>
          <p className="text-xs text-muted-foreground/60 mt-0.5">IA revisando seus documentos</p>
        </div>
        <ScanSearch className="h-3.5 w-3.5 text-primary"/>
      </CardHeader>
      <CardContent className="px-4 pb-4 space-y-2">
        {total > 0 ? (<>
            <div className="flex items-baseline gap-1.5">
              <p className="text-2xl font-bold text-primary">{total}</p>
              <span className="text-xs font-medium text-primary/70">
                {total === 1 ? "sugestão feita" : "sugestões feitas"}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">pela YourBrand este mês</p>
            {segments.length > 0 && (<>
                <div className="flex h-2 rounded-full overflow-hidden gap-px">
                  {segments.map((s) => (<div key={s.label} className={cn("h-full rounded-full", s.bar)} style={{ width: `${(s.count / total) * 100}%` }} title={`${s.label}: ${s.count}`}/>))}
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-0.5">
                  {segments.map((s) => (<span key={s.label} className="flex items-center gap-1 text-[10px] text-muted-foreground">
                      <span className={cn("h-1.5 w-1.5 rounded-full", s.dot)}/>
                      {s.count} {s.label}
                    </span>))}
                </div>
              </>)}
          </>) : (<>
            <p className="text-2xl font-bold text-primary">—</p>
            <p className="text-xs text-muted-foreground mt-0.5">nenhuma análise ainda este mês</p>
          </>)}
      </CardContent>
    </Card>);
}
const PERIOD_OPTIONS = [
    { value: "current" as const, label: "Este mês" },
    { value: "previous" as const, label: "Mês anterior" },
];
export function DashboardClient({ timeSavedPercent }: {
    timeSavedPercent: number;
}) {
    const { user } = useAuth();
    const greeting = getGreeting();
    const todayStr = formatDate(new Date());
    const firstName = user?.name?.split(" ")[0] || "Doutor";
    const [period, setPeriod] = useState<"current" | "previous">("current");
    const dateParams = useMemo(() => {
        const n = new Date();
        const toLocal = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        return {
            startOfMonthStr: toLocal(startOfMonth(n)),
            todayParam: toLocal(n),
            prevMonthEnd: toLocal(new Date(n.getFullYear(), n.getMonth(), 0)),
            prevMonthStart: toLocal(new Date(n.getFullYear(), n.getMonth() - 1, 1)),
        };
    }, []);
    const { data: stats, isLoading: isStatsLoading, isError: isStatsError } = useQuery<ConsultationStats>({
        queryKey: queryKeys.dashboard.stats(dateParams.startOfMonthStr, dateParams.todayParam, dateParams.todayParam),
        queryFn: () => api.getConsultationStats({
            start: dateParams.startOfMonthStr,
            end: dateParams.todayParam,
            today: dateParams.todayParam,
        }),
        staleTime: 5 * 60000,
    });
    const { data: recent = [], isLoading: isRecentLoading, isError: isRecentError } = useQuery<RecentConsultation[]>({
        queryKey: queryKeys.dashboard.recent(5),
        queryFn: () => api.getRecentConsultations(5),
    });
    const { data: prevStats, isLoading: isPrevStatsLoading } = useQuery<ConsultationStats>({
        queryKey: queryKeys.dashboard.stats(dateParams.prevMonthStart, dateParams.prevMonthEnd, ""),
        queryFn: () => api.getConsultationStats({
            start: dateParams.prevMonthStart,
            end: dateParams.prevMonthEnd,
        }),
        staleTime: 10 * 60000,
    });
    const isLoading = isStatsLoading ||
        isRecentLoading ||
        (period === "previous" && isPrevStatsLoading);
    const isError = isStatsError || isRecentError;
    const displayStats = period === "current" ? stats : prevStats;
    const totalAudioSeconds = displayStats?.totalAudioSeconds ?? 0;
    const timeSavedMinutes = Math.round((totalAudioSeconds * timeSavedPercent) / 60);
    const avgAudioMinutes = Math.round((displayStats?.avgAudioSeconds ?? 0) / 60);
    const estimatedPages = displayStats ? Math.round(displayStats.totalWords / 250) : 0;
    return (<div className="flex flex-col min-h-full">
      
      <div className="flex items-center justify-between border-b px-6 py-4">
        <div>
          <h1 className="text-lg font-semibold leading-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground capitalize">{todayStr}</p>
        </div>
        <SegmentedControl options={PERIOD_OPTIONS} value={period} onChange={(v) => setPeriod(v)} aria-label="Período do dashboard" className="text-xs"/>
      </div>

      
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {isLoading ? (<DashboardSkeleton />) : isError ? (<div className="flex flex-col items-center justify-center py-16 text-center">
            <p className="text-sm text-destructive font-medium">
              Não foi possível carregar os dados do dashboard.
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Verifique sua conexão e recarregue a página.
            </p>
          </div>) : (<>
            
            <div className="space-y-3">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">
                  {greeting}, {firstName}
                </h2>
                <p className="text-sm text-muted-foreground mt-0.5">
                  {period === "current"
                ? "Aqui está um resumo da sua atividade deste mês."
                : "Aqui está um resumo da sua atividade do mês anterior."}
                </p>
              </div>
              {period === "current" && stats && (<HighlightsStrip stats={stats} prevStats={prevStats} timeSavedMinutes={timeSavedMinutes}/>)}
            </div>

            
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-1 pt-4 px-4">
                  <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    {period === "current" ? "Este mês" : "Mês anterior"}
                  </CardTitle>
                  <Stethoscope className="h-3.5 w-3.5 text-muted-foreground"/>
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  <p className="text-2xl font-bold">{displayStats?.total ?? 0}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">consultas</p>
                </CardContent>
              </Card>

              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-1 pt-4 px-4">
                  <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    Hoje
                  </CardTitle>
                  <CalendarDays className="h-3.5 w-3.5 text-muted-foreground"/>
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  <p className="text-2xl font-bold">{displayStats?.todayCount ?? 0}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">consultas</p>
                </CardContent>
              </Card>

              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-1 pt-4 px-4">
                  <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    Tempo médio
                  </CardTitle>
                  <Clock className="h-3.5 w-3.5 text-muted-foreground"/>
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  <p className="text-2xl font-bold">
                    {avgAudioMinutes > 0 ? formatMinutes(avgAudioMinutes) : "—"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">por consulta</p>
                </CardContent>
              </Card>

              
              <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-primary/10">
                <CardHeader className="flex flex-row items-center justify-between pb-1 pt-4 px-4">
                  <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wide leading-tight">
                    Tempo economizado{" "}
                    <span className="text-[10px] normal-case tracking-normal font-normal">(est.)</span>
                  </CardTitle>
                  <Timer className="h-3.5 w-3.5 text-primary shrink-0"/>
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  <div className="flex items-baseline gap-2">
                    <p className="text-2xl font-bold text-primary">
                      {timeSavedMinutes > 0 ? formatMinutes(timeSavedMinutes) : "—"}
                    </p>
                    <span className="text-xs font-semibold text-green-600 dark:text-green-400">
                      ↓ {Math.round(timeSavedPercent * 100)}%
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    de {formatAudioSeconds(totalAudioSeconds)} de áudio
                  </p>
                  {timeSavedMinutes >= 60 && (<p className="text-[10px] text-primary/70 mt-1 font-medium">
                      ≈ {(timeSavedMinutes / 60).toFixed(1).replace(".", ",")}h do seu tempo de volta
                    </p>)}
                </CardContent>
              </Card>
            </div>

            
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <SecurityCard stats={displayStats}/>

              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2 pt-4 px-4">
                  <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    Palavras Transcritas
                  </CardTitle>
                  <Type className="h-3.5 w-3.5 text-muted-foreground"/>
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  <p className="text-2xl font-bold">
                    {displayStats && displayStats.totalWords > 0 ? formatWords(displayStats.totalWords) : "—"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {estimatedPages > 0 ? `≈ ${estimatedPages} páginas` : "nenhuma transcrição ainda"}
                  </p>
                </CardContent>
              </Card>

              <AlertsCard stats={displayStats}/>
            </div>

            
            <div className="grid gap-4 lg:grid-cols-3">
              
              <Card className="lg:col-span-2">
                <CardHeader className="flex flex-row items-center justify-between py-4 px-5">
                  <CardTitle className="text-sm font-semibold">Consultas Recentes</CardTitle>
                  <Link href="/consultations">
                    <Button variant="ghost" size="sm" className="gap-1 h-7 text-xs text-muted-foreground hover:text-foreground px-2">
                      Ver todas
                      <ArrowRight className="h-3 w-3"/>
                    </Button>
                  </Link>
                </CardHeader>
                <CardContent className="p-0">
                  {recent.length === 0 ? (<div className="flex flex-col items-center py-10 text-center px-6">
                      <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-3">
                        <Stethoscope className="h-5 w-5 text-muted-foreground"/>
                      </div>
                      <p className="text-sm font-medium">Nenhuma consulta ainda</p>
                      <p className="text-xs text-muted-foreground mt-0.5 mb-4">
                        Crie sua primeira consulta para começar.
                      </p>
                      <Link href="/consultations">
                        <Button size="sm" variant="outline" className="gap-1.5">
                          Ir para Consultas
                          <ArrowRight className="h-3.5 w-3.5"/>
                        </Button>
                      </Link>
                    </div>) : (<div className="divide-y">
                      {recent.map((c) => {
                    const datetime = c.startedAt || c.createdAt;
                    const displayName = c.title || "Consulta";
                    const patientName = c.patientName ?? null;
                    const docs = c.documentsCount ?? 0;
                    return (<Link key={c.id} href={`/consultations/${c.id}`} className="flex items-center justify-between px-5 py-3 hover:bg-muted/40 transition-colors group">
                            <div className="flex items-center gap-3">
                              <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center shrink-0">
                                <Stethoscope className="h-3.5 w-3.5 text-muted-foreground"/>
                              </div>
                              <div>
                                <p className="text-sm font-medium">{displayName}</p>
                                <p className="text-xs text-muted-foreground">
                                  {patientName && (<span className="mr-1.5">{patientName} ·</span>)}
                                  {formatRelativeDateTime(datetime)}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className={cn("text-[10px] font-medium px-1.5 py-0.5 rounded-full", docs > 0
                            ? "bg-green-500/10 text-green-700 dark:text-green-400"
                            : "bg-muted text-muted-foreground")}>
                                {docs > 0 ? `${docs} doc${docs > 1 ? "s" : ""}` : "sem docs"}
                              </span>
                              <ArrowRight className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity"/>
                            </div>
                          </Link>);
                })}
                    </div>)}
                </CardContent>
              </Card>

              
              <Card>
                <CardHeader className="py-4 px-5">
                  <CardTitle className="text-sm font-semibold">
                    {period === "current" ? "Métricas do mês" : "Métricas do mês anterior"}
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-5 pb-5 space-y-0">
                  
                  <div className="flex items-center justify-between py-2.5 border-b">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Mic className="h-3.5 w-3.5"/>
                      <span>Áudio processado</span>
                    </div>
                    <span className="text-sm font-semibold tabular-nums">
                      {formatAudioSeconds(totalAudioSeconds)}
                    </span>
                  </div>

                  
                  <div className="flex items-center justify-between py-2.5 border-b">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <ScanSearch className="h-3.5 w-3.5"/>
                      <span>Exames transcritos</span>
                    </div>
                    <span className="text-sm font-semibold tabular-nums">
                      {displayStats?.examesTranscritos ?? 0}
                    </span>
                  </div>

                  
                  <div className="flex items-center justify-between py-2.5 border-b">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <FileText className="h-3.5 w-3.5"/>
                      <span>Documentos gerados</span>
                    </div>
                    <span className="text-sm font-semibold tabular-nums">
                      {displayStats?.totalDocuments ?? 0}
                    </span>
                  </div>

                  
                  <div className="flex items-center justify-between py-2.5">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <CalendarDays className="h-3.5 w-3.5"/>
                      <span>Dia mais produtivo</span>
                    </div>
                    <span className="text-sm font-semibold tabular-nums">
                      {displayStats?.mostProductiveDay
                ? formatProductiveWeekday(displayStats.mostProductiveDay.weekday)
                : "—"}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>

          </>)}
      </div>
    </div>);
}
