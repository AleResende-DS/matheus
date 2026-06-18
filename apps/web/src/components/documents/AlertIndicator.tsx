"use client";
import { TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AlertLevel } from "@/hooks/use-document-alerts";
interface AlertIndicatorProps {
    level: AlertLevel | null;
    className?: string;
    size?: "sm" | "md";
}
const LEVEL_COLORS: Record<AlertLevel, {
    bg: string;
    text: string;
    border: string;
}> = {
    critical: {
        bg: "bg-red-600",
        text: "text-red-600",
        border: "border-red-600",
    },
    high: {
        bg: "bg-orange-600",
        text: "text-orange-600",
        border: "border-orange-600",
    },
    medium: {
        bg: "bg-yellow-500",
        text: "text-yellow-500",
        border: "border-yellow-500",
    },
    low: {
        bg: "bg-blue-600",
        text: "text-blue-600",
        border: "border-blue-600",
    },
};
export function AlertIndicator({ level, className, size = "sm" }: AlertIndicatorProps) {
    if (!level)
        return null;
    const colors = LEVEL_COLORS[level];
    const iconSize = size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";
    const isCritical = level === "critical";
    return (<span className={cn("relative inline-flex items-center justify-center flex-shrink-0", className)}>
      {isCritical && (<span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75"/>)}
      <TriangleAlert className={cn(iconSize, colors.text, "relative")} strokeWidth={2.5} role="img" aria-label={`Alerta ${level}`}/>
    </span>);
}
export { LEVEL_COLORS };
