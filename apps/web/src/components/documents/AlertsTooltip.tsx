"use client";
import { useState, useRef, useCallback, useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { AlertIndicator, LEVEL_COLORS } from "./AlertIndicator";
import type { AlertLevel, DocumentAlert } from "@/hooks/use-document-alerts";
interface AlertsTooltipProps {
    alerts: DocumentAlert[];
    onDismiss: (alertId: string) => void;
    children: React.ReactNode;
    className?: string;
}
const LEVEL_LABELS: Record<AlertLevel, string> = {
    critical: "Crítico",
    high: "Alto",
    medium: "Médio",
    low: "Baixo",
};
const LEVEL_ORDER: AlertLevel[] = ["critical", "high", "medium", "low"];
export function AlertsTooltip({ alerts, onDismiss, children, className, }: AlertsTooltipProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [isClickLocked, setIsClickLocked] = useState(false);
    const [position, setPosition] = useState({ top: 0, left: 0 });
    const containerRef = useRef<HTMLDivElement>(null);
    const tooltipRef = useRef<HTMLDivElement>(null);
    const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const hoverOpenTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const groupedAlerts = LEVEL_ORDER.reduce((acc, level) => {
        const levelAlerts = alerts.filter((a) => a.level === level && !a.dismissed);
        if (levelAlerts.length > 0) {
            acc[level] = levelAlerts;
        }
        return acc;
    }, {} as Record<AlertLevel, DocumentAlert[]>);
    const activeAlerts = alerts.filter((a) => !a.dismissed);
    const hasAlerts = activeAlerts.length > 0;
    const updatePosition = useCallback(() => {
        if (!containerRef.current)
            return;
        const rect = containerRef.current.getBoundingClientRect();
        const tooltipWidth = 420;
        const padding = 8;
        let left = rect.right + padding;
        if (left + tooltipWidth > window.innerWidth) {
            left = rect.left - tooltipWidth - padding;
        }
        left = Math.max(padding, Math.min(left, window.innerWidth - tooltipWidth - padding));
        let top = rect.top;
        const maxTop = window.innerHeight - 450;
        top = Math.max(padding, Math.min(top, maxTop));
        setPosition({ top, left });
    }, []);
    const handleMouseEnter = useCallback(() => {
        if (hoverTimeoutRef.current) {
            clearTimeout(hoverTimeoutRef.current);
        }
        if (hasAlerts && !isOpen) {
            hoverOpenTimeoutRef.current = setTimeout(() => {
                updatePosition();
                setIsOpen(true);
            }, 500);
        }
        else if (hasAlerts && isOpen) {
            updatePosition();
        }
    }, [hasAlerts, isOpen, updatePosition]);
    const handleMouseLeave = useCallback(() => {
        if (hoverOpenTimeoutRef.current) {
            clearTimeout(hoverOpenTimeoutRef.current);
            hoverOpenTimeoutRef.current = null;
        }
        if (isClickLocked)
            return;
        hoverTimeoutRef.current = setTimeout(() => {
            setIsOpen(false);
        }, 150);
    }, [isClickLocked]);
    const handleClick = useCallback((e: React.MouseEvent) => {
        e.stopPropagation();
        if (!hasAlerts)
            return;
        if (isClickLocked) {
            setIsClickLocked(false);
            setIsOpen(false);
        }
        else {
            updatePosition();
            setIsClickLocked(true);
            setIsOpen(true);
        }
    }, [hasAlerts, isClickLocked, updatePosition]);
    useEffect(() => {
        if (!isClickLocked || !isOpen)
            return;
        const handleClickOutside = (e: MouseEvent) => {
            if (containerRef.current &&
                !containerRef.current.contains(e.target as Node) &&
                tooltipRef.current &&
                !tooltipRef.current.contains(e.target as Node)) {
                setIsClickLocked(false);
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [isClickLocked, isOpen]);
    useEffect(() => {
        if (!isOpen)
            return;
        const handleUpdate = () => updatePosition();
        window.addEventListener("scroll", handleUpdate, true);
        window.addEventListener("resize", handleUpdate);
        return () => {
            window.removeEventListener("scroll", handleUpdate, true);
            window.removeEventListener("resize", handleUpdate);
        };
    }, [isOpen, updatePosition]);
    useEffect(() => {
        return () => {
            if (hoverTimeoutRef.current) {
                clearTimeout(hoverTimeoutRef.current);
            }
            if (hoverOpenTimeoutRef.current) {
                clearTimeout(hoverOpenTimeoutRef.current);
            }
        };
    }, []);
    const handleDismiss = useCallback((alertId: string) => {
        onDismiss(alertId);
    }, [onDismiss]);
    if (!hasAlerts) {
        return <>{children}</>;
    }
    const tooltipContent = isOpen && typeof document !== "undefined" ? createPortal(<div ref={tooltipRef} className={cn("w-[420px] max-w-[calc(100vw-16px)]", "rounded-lg border bg-popover shadow-xl", "animate-in fade-in-0 zoom-in-95 duration-150")} style={{
            position: "fixed",
            zIndex: 99999,
            top: position.top,
            left: position.left,
        }} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
      
      <div className="flex items-center justify-between border-b px-4 py-2.5">
        <span className="text-sm font-semibold">
          Alertas Clínicos ({activeAlerts.length})
        </span>
        {isClickLocked && (<Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => {
                setIsClickLocked(false);
                setIsOpen(false);
            }}>
            <X className="h-4 w-4"/>
          </Button>)}
      </div>

      
      <div className="max-h-[400px] overflow-y-auto p-3">
        {LEVEL_ORDER.map((level) => {
            const levelAlerts = groupedAlerts[level];
            if (!levelAlerts)
                return null;
            return (<div key={level} className="mb-3 last:mb-0">
              
              <div className="flex items-center gap-2 px-1 py-1.5">
                <AlertIndicator level={level} size="sm"/>
                <span className={cn("text-xs font-bold uppercase tracking-wide", LEVEL_COLORS[level].text)}>
                  {LEVEL_LABELS[level]} ({levelAlerts.length})
                </span>
              </div>

              
              <div className="space-y-2">
                {levelAlerts.map((alert) => (<AlertItem key={alert.id} alert={alert} onDismiss={handleDismiss}/>))}
              </div>
            </div>);
        })}
      </div>
    </div>, document.body) : null;
    return (<div ref={containerRef} className={cn("relative inline-flex items-center", className)} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
      <div onClick={handleClick} className="inline-flex items-center cursor-pointer">
        {children}
      </div>
      {tooltipContent}
    </div>);
}
function AlertItem({ alert, onDismiss, }: {
    alert: DocumentAlert;
    onDismiss: (alertId: string) => void;
}) {
    const colors = LEVEL_COLORS[alert.level];
    return (<div className={cn("rounded-md bg-muted/50 p-3", colors.border)} style={{ borderLeftWidth: "3px", borderLeftStyle: "solid" }}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium leading-snug">{alert.title}</p>
          <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
            {alert.description}
          </p>
          {alert.suggestion && (<p className="mt-2 text-xs text-muted-foreground/90 leading-relaxed">
              <span className="font-medium">💡 Sugestão:</span> {alert.suggestion}
            </p>)}
        </div>
        <Button variant="ghost" size="icon" className="h-6 w-6 flex-shrink-0 opacity-50 hover:opacity-100" onClick={(e) => {
            e.stopPropagation();
            onDismiss(alert.id);
        }} title="Dispensar alerta">
          <X className="h-3.5 w-3.5"/>
        </Button>
      </div>
    </div>);
}
