"use client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
const DAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const DOW_ORDER = [1, 2, 3, 4, 5, 6, 0];
const INTENSITY_CLASSES = [
    "bg-muted",
    "bg-indigo-100",
    "bg-indigo-200",
    "bg-indigo-400",
    "bg-indigo-600",
];
interface PeakHoursHeatmapProps {
    data: {
        dow: number;
        hour: number;
        count: number;
    }[];
}
function getIntensity(count: number, max: number): number {
    if (count === 0 || max === 0)
        return 0;
    const ratio = count / max;
    if (ratio < 0.25)
        return 1;
    if (ratio < 0.5)
        return 2;
    if (ratio < 0.75)
        return 3;
    return 4;
}
export function PeakHoursHeatmap({ data }: PeakHoursHeatmapProps) {
    const max = Math.max(...data.map((d) => d.count), 1);
    const lookup = new Map<number, Map<number, number>>();
    for (const row of data) {
        if (!lookup.has(row.dow))
            lookup.set(row.dow, new Map());
        lookup.get(row.dow)!.set(row.hour, row.count);
    }
    const hours = Array.from({ length: 24 }, (_, i) => i);
    return (<Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold">Pico de Horários</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <div className="min-w-[560px]">
            
            <div className="flex mb-1 ml-8">
              {hours.map((h) => (<div key={h} className="flex-1 text-center text-[9px] text-muted-foreground">
                  {h % 3 === 0 ? `${h}h` : ""}
                </div>))}
            </div>
            
            {DOW_ORDER.map((dow) => (<div key={dow} className="flex items-center gap-1 mb-0.5">
                <span className="w-7 text-[10px] text-muted-foreground text-right shrink-0">
                  {DAYS[dow]}
                </span>
                {hours.map((h) => {
                const count = lookup.get(dow)?.get(h) ?? 0;
                const intensity = getIntensity(count, max);
                return (<div key={h} title={`${DAYS[dow]} ${h}h: ${count}`} className={`flex-1 h-4 rounded-sm ${INTENSITY_CLASSES[intensity]}`}/>);
            })}
              </div>))}
            
            <div className="flex items-center gap-2 mt-3 justify-end">
              <span className="text-[10px] text-muted-foreground">Menos</span>
              {INTENSITY_CLASSES.map((cls, i) => (<div key={i} className={`w-3.5 h-3.5 rounded-sm ${cls}`}/>))}
              <span className="text-[10px] text-muted-foreground">Mais</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>);
}
