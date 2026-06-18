"use client";
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, } from "recharts";
import { Users, UserCheck, UserMinus, Clock, FileText, Repeat, UserPlus } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAdminOverview } from "@/hooks/use-admin";
import { StatCard } from "./stat-card";
import { ConversionFunnel } from "./conversion-funnel";
import { PeakHoursHeatmap } from "./peak-hours-heatmap";
const PIE_COLORS = ["#6366f1", "#a5b4fc"];
function formatDuration(seconds: number): string {
    if (seconds >= 60)
        return `${Math.round(seconds / 60)}min`;
    return `${seconds}s`;
}
function formatDate(date: string): string {
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    return `${day}/${month}`;
}
function pctChange(current: number, previous: number): number {
    if (previous === 0)
        return 0;
    return ((current - previous) / previous) * 100;
}
interface OverviewTabProps {
    startDate: string;
    endDate: string;
}
export function OverviewTab({ startDate, endDate }: OverviewTabProps) {
    const { data, isLoading } = useAdminOverview({ startDate, endDate });
    if (isLoading) {
        return (<div className="space-y-4">
        <div className="grid grid-cols-5 gap-3">
          {Array.from({ length: 5 }).map((_, i) => (<Skeleton key={i} className="h-24 rounded-xl"/>))}
        </div>
        <div className="grid gap-3" style={{ gridTemplateColumns: "1fr 2fr" }}>
          <Skeleton className="h-48 rounded-xl"/>
          <Skeleton className="h-48 rounded-xl"/>
        </div>
        <div className="grid grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (<Skeleton key={i} className="h-24 rounded-xl"/>))}
        </div>
        <div className="grid gap-3" style={{ gridTemplateColumns: "1fr 2fr" }}>
          <Skeleton className="h-64 rounded-xl"/>
          <Skeleton className="h-64 rounded-xl"/>
        </div>
        <Skeleton className="h-48 rounded-xl"/>
      </div>);
    }
    if (!data)
        return null;
    const { kpis, planSplit, growthData, consultationMetrics, heatmap, funnel, businessMetrics } = data;
    const bm: any = businessMetrics ?? {};
    const planSplitFormatted = (planSplit ?? []).map((p: any) => {
        const interval = p.billingInterval ?? p.interval ?? "";
        return {
            name: interval === "MONTHLY" || interval === "month" ? "Mensal" : interval === "YEARLY" || interval === "year" ? "Anual" : "Outros",
            value: p.count ?? p._count ?? 0,
        };
    });
    const users = growthData?.newUsers ?? growthData?.users ?? [];
    const consultations = growthData?.newConsultations ?? growthData?.consultations ?? [];
    const growthFormatted = users.map((u: {
        period: string;
        count: number;
    }, i: number) => ({
        period: formatDate(u.period),
        Contas: u.count,
        Consultas: consultations[i]?.count ?? 0,
    }));
    return (<div className="space-y-4">
      
      <div className="grid grid-cols-5 gap-3">
        <StatCard title="Total Contas" value={(kpis?.totalUsers ?? 0).toLocaleString("pt-BR")} icon={Users} trend={kpis?.prevTotalUsers ? { value: pctChange(kpis.totalUsers, kpis.prevTotalUsers) } : undefined} variant="hero"/>
        <StatCard title="2+ Consultas" value={(kpis?.usersWithTwoPlus ?? 0).toLocaleString("pt-BR")} icon={UserCheck} variant="hero"/>
        <StatCard title="Free" value={(kpis?.freeUsers ?? 0).toLocaleString("pt-BR")} icon={UserPlus} variant="hero"/>
        <StatCard title="Trial 7 dias" value={(kpis?.trialUsers ?? 0).toLocaleString("pt-BR")} icon={Clock} variant="hero"/>
        <StatCard title="Pagantes" value={(kpis?.payingUsers ?? 0).toLocaleString("pt-BR")} icon={UserCheck} trend={kpis?.prevPayingUsers ? { value: pctChange(kpis.payingUsers, kpis.prevPayingUsers) } : undefined} variant="hero"/>
        <StatCard title="Cortesia" value={(kpis?.complimentaryUsers ?? 0).toLocaleString("pt-BR")} icon={UserCheck} variant="hero"/>
      </div>

      
      <div className="grid gap-3" style={{ gridTemplateColumns: "1fr 2fr" }}>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Split de Planos</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center h-40">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={planSplitFormatted} cx="50%" cy="50%" innerRadius={45} outerRadius={65} paddingAngle={3} dataKey="value">
                  {planSplitFormatted.map((_, index) => (<Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]}/>))}
                </Pie>
                <Tooltip formatter={(value: number) => value.toLocaleString("pt-BR")}/>
                <Legend iconSize={8} wrapperStyle={{ fontSize: 11 }}/>
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Crescimento</CardTitle>
          </CardHeader>
          <CardContent className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={growthFormatted} margin={{ top: 0, right: 8, left: -20, bottom: 0 }}>
                <XAxis dataKey="period" tick={{ fontSize: 10 }}/>
                <YAxis tick={{ fontSize: 10 }}/>
                <Tooltip />
                <Legend iconSize={8} wrapperStyle={{ fontSize: 11 }}/>
                <Bar dataKey="Contas" stackId="a" fill="#6366f1" radius={[0, 0, 0, 0]}/>
                <Bar dataKey="Consultas" stackId="a" fill="#a5b4fc" radius={[3, 3, 0, 0]}/>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      
      <div className="grid grid-cols-4 gap-3">
        <StatCard title="Mais longa" value={formatDuration(consultationMetrics.longestDurationSec ?? consultationMetrics.longestSeconds ?? 0)} icon={Clock}/>
        <StatCard title="Mais curta" value={formatDuration(consultationMetrics.shortestDurationSec ?? consultationMetrics.shortestSeconds ?? 0)} icon={Clock}/>
        <StatCard title="Duração média" value={formatDuration(consultationMetrics.avgDurationSec ?? consultationMetrics.avgSeconds ?? 0)} icon={Repeat}/>
        <StatCard title="Docs / Consulta" value={(consultationMetrics.avgDocsPerConsultation ?? 0).toFixed(1)} icon={FileText}/>
      </div>

      
      <div className="grid gap-3" style={{ gridTemplateColumns: "1fr 2fr" }}>
        <ConversionFunnel data={Array.isArray(funnel) ? funnel : [
            { stage: "signup", count: (funnel as any)?.signup ?? 0 },
            { stage: "first_consultation", count: (funnel as any)?.firstConsultation ?? 0 },
            { stage: "second_consultation", count: (funnel as any)?.secondConsultation ?? 0 },
            { stage: "trial", count: (funnel as any)?.trial ?? 0 },
            { stage: "paying", count: (funnel as any)?.paying ?? 0 },
        ]}/>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Métricas de Negócio</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-3 gap-4">
            <div className="space-y-0.5">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Assinaturas Mensais</p>
              <p className="text-2xl font-extrabold">{(bm.monthlySubscriptions ?? bm.monthlySubCount ?? 0).toLocaleString("pt-BR")}</p>
            </div>
            <div className="space-y-0.5">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Assinaturas Anuais</p>
              <p className="text-2xl font-extrabold">{(bm.yearlySubscriptions ?? bm.yearlySubCount ?? 0).toLocaleString("pt-BR")}</p>
            </div>
            <div className="space-y-0.5">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Churn</p>
              <p className="text-2xl font-extrabold">{((bm.churnRate ?? 0) * 100).toFixed(1)}%</p>
            </div>
            <div className="space-y-0.5">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Referral Conv.</p>
              <p className="text-2xl font-extrabold">
                {((bm.referralConversion ?? bm.referralConversionRate ?? 0) * 100).toFixed(1)}%
              </p>
              <p className="text-xs text-muted-foreground">taxa de conversão</p>
            </div>
          </CardContent>
        </Card>
      </div>

      
      <PeakHoursHeatmap data={heatmap}/>
    </div>);
}
