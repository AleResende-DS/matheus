"use client";
import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { format, subDays, subMonths } from "date-fns";
import { ptBR } from "date-fns/locale";
type Shortcut = "7d" | "30d" | "90d" | "12m" | "all";
interface DateRange {
    startDate: string;
    endDate: string;
}
interface DateRangePickerProps {
    value: DateRange;
    onChange: (range: DateRange) => void;
}
const SHORTCUTS: {
    label: string;
    value: Shortcut;
}[] = [
    { label: "7d", value: "7d" },
    { label: "30d", value: "30d" },
    { label: "90d", value: "90d" },
    { label: "12m", value: "12m" },
    { label: "All", value: "all" },
];
function getShortcutRange(shortcut: Shortcut): DateRange {
    const today = format(new Date(), "yyyy-MM-dd");
    switch (shortcut) {
        case "7d": return { startDate: format(subDays(new Date(), 7), "yyyy-MM-dd"), endDate: today };
        case "30d": return { startDate: format(subDays(new Date(), 30), "yyyy-MM-dd"), endDate: today };
        case "90d": return { startDate: format(subDays(new Date(), 90), "yyyy-MM-dd"), endDate: today };
        case "12m": return { startDate: format(subMonths(new Date(), 12), "yyyy-MM-dd"), endDate: today };
        case "all": return { startDate: "2024-01-01", endDate: today };
    }
}
export function getDefaultDateRange(): DateRange { return getShortcutRange("30d"); }
export function DateRangePicker({ value, onChange }: DateRangePickerProps) {
    const [open, setOpen] = useState(false);
    const activeShortcut = useMemo(() => {
        return SHORTCUTS.find((s) => {
            const range = getShortcutRange(s.value);
            return range.startDate === value.startDate && range.endDate === value.endDate;
        })?.value ?? null;
    }, [value]);
    return (<div className="flex items-center gap-2">
      <div className="flex bg-background border rounded-lg overflow-hidden">
        {SHORTCUTS.map((s) => (<button key={s.value} onClick={() => onChange(getShortcutRange(s.value))} className={cn("px-3 py-1.5 text-xs font-medium transition-colors", activeShortcut === s.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
            {s.label}
          </button>))}
      </div>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs">
            <CalendarIcon className="h-3 w-3"/>
            {activeShortcut ? "Custom" : `${value.startDate} — ${value.endDate}`}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="end">
          <Calendar mode="range" selected={{ from: new Date(value.startDate), to: new Date(value.endDate) }} onSelect={(range) => {
            if (range?.from && range?.to) {
                onChange({ startDate: format(range.from, "yyyy-MM-dd"), endDate: format(range.to, "yyyy-MM-dd") });
                setOpen(false);
            }
        }} locale={ptBR} numberOfMonths={2}/>
        </PopoverContent>
      </Popover>
    </div>);
}
