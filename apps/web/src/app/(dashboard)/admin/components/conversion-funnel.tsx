"use client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
const STAGE_LABELS: Record<string, string> = {
    signup: "Signup",
    first_consultation: "1a Consulta",
    second_consultation: "2a Consulta",
    trial: "Trial",
    paying: "Pagante",
};
const STAGE_COLORS = ["#6366f1", "#818cf8", "#a5b4fc", "#c7d2fe", "#10b981"];
interface ConversionFunnelProps {
    data: {
        stage: string;
        count: number;
    }[];
}
export function ConversionFunnel({ data }: ConversionFunnelProps) {
    const max = data[0]?.count ?? 1;
    return (<Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold">Funil de Conversão</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {data.map((item, i) => {
            const prev = data[i - 1];
            const pct = prev ? ((item.count / prev.count) * 100).toFixed(1) : null;
            const width = ((item.count / max) * 100).toFixed(1);
            const color = STAGE_COLORS[i % STAGE_COLORS.length];
            const label = STAGE_LABELS[item.stage] ?? item.stage;
            return (<div key={item.stage} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground font-medium">{label}</span>
                <div className="flex items-center gap-2">
                  <span className="font-semibold tabular-nums">{item.count.toLocaleString("pt-BR")}</span>
                  {pct !== null && (<span className="text-muted-foreground">({pct}%)</span>)}
                </div>
              </div>
              <div className="h-5 w-full rounded bg-muted overflow-hidden">
                <div className="h-full rounded transition-all duration-500" style={{ width: `${width}%`, backgroundColor: color }}/>
              </div>
            </div>);
        })}
      </CardContent>
    </Card>);
}
