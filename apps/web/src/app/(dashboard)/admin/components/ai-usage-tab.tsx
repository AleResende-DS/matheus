"use client";
import { useState } from "react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, Cell, } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { LabelledSwitch } from "@/components/ui/switch";
import { useAdminAiUsage } from "@/hooks/use-admin";
import { useCurrency } from "@/hooks/use-currency";
import { StatCard } from "./stat-card";
const AGENT_COLORS = [
    "#6366f1",
    "#818cf8",
    "#a5b4fc",
    "#c7d2fe",
    "#e0e7ff",
    "#ddd6fe",
    "#c4b5fd",
];
function formatTokens(value: number | null | undefined): string {
    const v = value ?? 0;
    if (v >= 1000000)
        return `${(v / 1000000).toFixed(1)}M`;
    if (v >= 1000)
        return `${(v / 1000).toFixed(1)}K`;
    return String(v);
}
function getErrorColor(rate: number): string {
    if (rate < 2)
        return "text-emerald-600";
    if (rate < 5)
        return "text-amber-500";
    return "text-red-500";
}
function getErrorBg(rate: number): string {
    if (rate < 2)
        return "#10b981";
    if (rate < 5)
        return "#f59e0b";
    return "#ef4444";
}
type Mode = "cost" | "tokens";
interface Props {
    startDate: string;
    endDate: string;
}
function LoadingSkeleton() {
    return (<div className="space-y-6">
      <div className="grid grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (<Skeleton key={i} className="h-24 rounded-xl"/>))}
      </div>
      <div className="grid gap-4" style={{ gridTemplateColumns: "2fr 1fr" }}>
        <Skeleton className="h-64 rounded-xl"/>
        <Skeleton className="h-64 rounded-xl"/>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Skeleton className="h-64 rounded-xl"/>
        <Skeleton className="h-64 rounded-xl"/>
      </div>
    </div>);
}
export function AiUsageTab({ startDate, endDate }: Props) {
    const [mode, setMode] = useState<Mode>("cost");
    const { currency, setCurrency, formatCost } = useCurrency();
    const { data, isLoading } = useAdminAiUsage({ startDate, endDate });
    if (isLoading)
        return <LoadingSkeleton />;
    if (!data)
        return null;
    const { totals: _totals, perAgent: _perAgent, timeSeries: _timeSeries, errorRates: _errorRates, docTypes: _docTypes, } = data;
    const totals = {
        totalCost: _totals?.totalCost ?? 0,
        totalTokens: _totals?.totalTokens ?? 0,
        promptTokens: _totals?.promptTokens ?? 0,
        outputTokens: _totals?.outputTokens ?? 0,
        totalRuns: _totals?.totalRuns ?? 0,
        distinctUsers: _totals?.distinctUsers ?? 0,
        distinctConsultations: _totals?.distinctConsultations ?? 0,
        totalConsultationMinutes: _totals?.totalConsultationMinutes ?? 0,
    };
    const perAgent = _perAgent ?? [];
    const timeSeries = { data: _timeSeries?.data ?? [] };
    const errorRates = _errorRates ?? [];
    const docTypes = _docTypes ?? [];
    const mainValue = mode === "cost"
        ? formatCost(totals.totalCost)
        : formatTokens(totals.totalTokens);
    const altValue = mode === "cost"
        ? formatTokens(totals.totalTokens)
        : formatCost(totals.totalCost);
    const perUserValue = mode === "cost"
        ? formatCost(totals.distinctUsers > 0 ? totals.totalCost / totals.distinctUsers : 0)
        : formatTokens(totals.distinctUsers > 0 ? totals.totalTokens / totals.distinctUsers : 0);
    const perUserAlt = mode === "cost"
        ? formatTokens(totals.distinctUsers > 0 ? totals.totalTokens / totals.distinctUsers : 0)
        : formatCost(totals.distinctUsers > 0 ? totals.totalCost / totals.distinctUsers : 0);
    const perConsultValue = mode === "cost"
        ? formatCost(totals.distinctConsultations > 0 ? totals.totalCost / totals.distinctConsultations : 0)
        : formatTokens(totals.distinctConsultations > 0 ? totals.totalTokens / totals.distinctConsultations : 0);
    const perConsultAlt = mode === "cost"
        ? formatTokens(totals.distinctConsultations > 0 ? totals.totalTokens / totals.distinctConsultations : 0)
        : formatCost(totals.distinctConsultations > 0 ? totals.totalCost / totals.distinctConsultations : 0);
    const perMinuteValue = mode === "cost"
        ? formatCost(totals.totalConsultationMinutes > 0 ? totals.totalCost / totals.totalConsultationMinutes : 0)
        : formatTokens(totals.totalConsultationMinutes > 0 ? totals.totalTokens / totals.totalConsultationMinutes : 0);
    const perMinuteAlt = mode === "cost"
        ? formatTokens(totals.totalConsultationMinutes > 0 ? totals.totalTokens / totals.totalConsultationMinutes : 0)
        : formatCost(totals.totalConsultationMinutes > 0 ? totals.totalCost / totals.totalConsultationMinutes : 0);
    const timeSeriesData = timeSeries.data.map((d) => ({
        period: d.period,
        value: mode === "cost" ? d.cost : d.tokens,
    }));
    const agentTotal = perAgent.reduce((sum, a) => sum + (mode === "cost" ? a.totalCost : a.totalTokens), 0);
    const docTotal = docTypes.reduce((sum, d) => sum + d.count, 0);
    return (<div className="space-y-6">
      
      <div className="flex justify-end gap-3">
        {mode === "cost" && (<LabelledSwitch leftLabel="USD" rightLabel="BRL" checked={currency === "BRL"} onCheckedChange={(checked) => setCurrency(checked ? "BRL" : "USD")}/>)}
        <LabelledSwitch leftLabel="$ Custo" rightLabel="Tokens" checked={mode === "tokens"} onCheckedChange={(checked) => setMode(checked ? "tokens" : "cost")}/>
      </div>

      
      <div className="grid grid-cols-3 gap-4">
        <StatCard title="Total" value={mainValue} subtitle={altValue} variant="hero"/>
        <StatCard title="Input Tokens" value={formatTokens(totals.promptTokens)}/>
        <StatCard title="Output Tokens" value={formatTokens(totals.totalTokens - totals.promptTokens)} subtitle="inclui pensamento"/>
        <StatCard title="Por usuário" value={perUserValue} subtitle={perUserAlt}/>
        <StatCard title="Por consulta" value={perConsultValue} subtitle={perConsultAlt}/>
        <StatCard title="Por minuto" value={perMinuteValue} subtitle={perMinuteAlt}/>
      </div>

      
      <div className="grid gap-4" style={{ gridTemplateColumns: "2fr 1fr" }}>
        
        <Card>
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Evolução temporal
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={timeSeriesData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="aiUsageGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="period" tick={{ fontSize: 10 }} tickLine={false} axisLine={false}/>
                <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={mode === "cost" ? (v) => formatCost(v) : formatTokens} width={52}/>
                <Tooltip formatter={(value: number) => mode === "cost" ? formatCost(value) : formatTokens(value)} labelStyle={{ fontSize: 11 }} contentStyle={{ fontSize: 11 }}/>
                <Area type="monotone" dataKey="value" stroke="#6366f1" strokeWidth={2} fill="url(#aiUsageGradient)" dot={false}/>
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        
        <Card>
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Por agente
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4 space-y-2">
            {perAgent.map((agent, i) => {
            const agentValue = mode === "cost" ? agent.totalCost : agent.totalTokens;
            const pct = agentTotal > 0 ? (agentValue / agentTotal) * 100 : 0;
            const color = AGENT_COLORS[i % AGENT_COLORS.length];
            return (<div key={agent.agent}>
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="text-xs truncate max-w-[130px]" title={agent.agent}>
                      {agent.agent}
                    </span>
                    <span className="text-xs font-medium tabular-nums">
                      {mode === "cost" ? formatCost(agentValue) : formatTokens(agentValue)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                    <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: color }}/>
                  </div>
                </div>);
        })}
          </CardContent>
        </Card>
      </div>

      
      <div className="grid grid-cols-2 gap-4">
        
        <Card>
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Taxa de erros por agente
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4 space-y-2">
            {errorRates.map((row) => (<div key={row.agent} className="flex items-center gap-3">
                <span className="text-xs truncate flex-1 max-w-[150px]" title={row.agent}>
                  {row.agent}
                </span>
                <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                  <div className="h-full rounded-full transition-all" style={{
                width: `${Math.min(row.errorRate, 100)}%`,
                backgroundColor: getErrorBg(row.errorRate),
            }}/>
                </div>
                <span className={cn("text-xs font-semibold tabular-nums w-10 text-right", getErrorColor(row.errorRate))}>
                  {row.errorRate.toFixed(1)}%
                </span>
              </div>))}
          </CardContent>
        </Card>

        
        <Card>
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Tipos de documento gerados
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={docTypes} layout="vertical" margin={{ top: 0, right: 8, left: 0, bottom: 0 }}>
                <XAxis type="number" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={(v) => docTotal > 0 ? `${((v / docTotal) * 100).toFixed(0)}%` : "0%"}/>
                <YAxis type="category" dataKey="type" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} width={110}/>
                <Tooltip formatter={(value: number) => [
            `${value} (${docTotal > 0 ? ((value / docTotal) * 100).toFixed(1) : 0}%)`,
            "Documentos",
        ]} labelStyle={{ fontSize: 11 }} contentStyle={{ fontSize: 11 }}/>
                <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                  {docTypes.map((_, i) => (<Cell key={i} fill={AGENT_COLORS[i % AGENT_COLORS.length]}/>))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>);
}
