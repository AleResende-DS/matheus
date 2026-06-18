"use client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
interface StatCardProps {
    title: string;
    value: string | number;
    subtitle?: string;
    icon?: LucideIcon;
    trend?: {
        value: number;
        label?: string;
    };
    variant?: "default" | "hero";
}
export function StatCard({ title, value, subtitle, icon: Icon, trend, variant = "default" }: StatCardProps) {
    const isHero = variant === "hero";
    return (<Card className={cn(isHero && "bg-gradient-to-br from-indigo-500 to-violet-500 text-white border-0")}>
      <CardHeader className="flex flex-row items-center justify-between pb-1 pt-4 px-4">
        <CardTitle className={cn("text-[10px] font-medium uppercase tracking-wider", isHero ? "text-white/70" : "text-muted-foreground")}>
          {title}
        </CardTitle>
        {Icon && <Icon className={cn("h-3.5 w-3.5", isHero ? "text-white/70" : "text-muted-foreground")}/>}
      </CardHeader>
      <CardContent className="px-4 pb-4">
        <p className={cn("text-2xl font-extrabold", !isHero && "text-foreground")}>
          {value}
        </p>
        {(subtitle || trend) && (<div className="flex items-center gap-1 mt-0.5">
            {trend && (<span className={cn("text-[10px] font-medium", isHero ? "text-white/80" : trend.value >= 0 ? "text-emerald-600" : "text-red-500")}>
                {trend.value >= 0 ? "+" : ""}{trend.value.toFixed(1)}%
              </span>)}
            {subtitle && (<span className={cn("text-xs", isHero ? "text-white/60" : "text-muted-foreground")}>
                {subtitle}
              </span>)}
          </div>)}
      </CardContent>
    </Card>);
}
