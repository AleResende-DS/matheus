"use client";
import { format, parse } from "date-fns";
import { ptBR } from "date-fns/locale";
import { type DateRange } from "react-day-picker";
import { CalendarRange, HelpCircle, Search, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
export interface ConsultationFiltersValue {
    start: string;
    end: string;
    showCompleted?: boolean;
    noDocuments?: boolean;
}
export function ConsultationFilters({ search, onSearchChange, value, onChange, }: {
    search: string;
    onSearchChange: (value: string) => void;
    value: ConsultationFiltersValue;
    onChange: (value: ConsultationFiltersValue) => void;
}) {
    const hasActiveFilters = value.start || value.end || value.showCompleted;
    const startDateValue = value.start
        ? parse(value.start, "yyyy-MM-dd", new Date())
        : undefined;
    const endDateValue = value.end
        ? parse(value.end, "yyyy-MM-dd", new Date())
        : undefined;
    const dateRange: DateRange | undefined = startDateValue
        ? { from: startDateValue, to: endDateValue ?? undefined }
        : undefined;
    const handleDateRangeChange = (range: DateRange | undefined) => {
        onChange({
            ...value,
            start: range?.from ? format(range.from, "yyyy-MM-dd") : "",
            end: range?.to ? format(range.to, "yyyy-MM-dd") : "",
        });
    };
    return (<div className="flex w-full items-center gap-2">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/>
        <Input placeholder="Buscar por paciente..." value={search} onChange={(e) => onSearchChange(e.target.value)} className="pl-9"/>
      </div>

      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" className="gap-2">
            <Filter className="h-4 w-4"/>
            <span className="hidden sm:inline">Filtros</span>
            {hasActiveFilters ? <span className="h-2 w-2 rounded-full bg-primary"/> : null}
          </Button>
        </PopoverTrigger>

        <PopoverContent align="end" className="w-[360px] sm:w-[440px] p-4">
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <p className="text-xs text-muted-foreground">Período</p>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button type="button" className="inline-flex h-5 w-5 items-center justify-center text-muted-foreground" aria-label="Ajuda sobre seleção de período">
                        <HelpCircle className="h-4 w-4"/>
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="top">
                      Basta dar 2 cliques para alterar a data inicial.
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              <div className={cn("flex items-center gap-2 rounded-md border px-3 py-2 text-sm", !dateRange?.from && "text-muted-foreground")}>
                <CalendarRange className="h-4 w-4"/>
                {dateRange?.from
            ? dateRange.to
                ? `${format(dateRange.from, "dd/MM/yyyy", { locale: ptBR })} - ${format(dateRange.to, "dd/MM/yyyy", { locale: ptBR })}`
                : format(dateRange.from, "dd/MM/yyyy", { locale: ptBR })
            : "Selecione o período"}
              </div>
              <div className="rounded-md border">
                <Calendar initialFocus mode="range" defaultMonth={dateRange?.from} selected={dateRange} onSelect={handleDateRangeChange} numberOfMonths={1} locale={ptBR} className="p-4 !w-full [--cell-size:2.6rem] sm:[--cell-size:2.8rem] md:[--cell-size:3.1rem]" classNames={{
            month: "flex flex-col w-full gap-6",
            table: "w-full",
            weekdays: "flex gap-1 sm:gap-2",
            week: "flex w-full gap-1 sm:gap-2 mt-3",
        }}/>
              </div>
            </div>

            <div className="space-y-3 border-t pt-3">
              <div className="flex items-center space-x-2">
                <Checkbox id="show-completed" checked={value.showCompleted ?? false} onCheckedChange={(checked) => onChange({ ...value, showCompleted: checked === true })}/>
                <Label htmlFor="show-completed" className="text-sm font-normal leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                  Mostrar consultas finalizadas
                </Label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <Button variant="ghost" onClick={() => onChange({ start: "", end: "", showCompleted: true })}>
                Limpar
              </Button>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>);
}
