"use client";
import * as React from "react";
import { format, parse, isValid } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
interface DatePickerProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    disabled?: boolean;
    className?: string;
}
function maskDateInput(raw: string): string {
    const digits = raw.replace(/\D/g, "").slice(0, 8);
    if (digits.length <= 2)
        return digits;
    if (digits.length <= 4)
        return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}
export function DatePicker({ value, onChange, placeholder = "dd/mm/aaaa", disabled, className, }: DatePickerProps) {
    const [open, setOpen] = React.useState(false);
    const selected = value ? parse(value, "yyyy-MM-dd", new Date()) : undefined;
    const displayValue = selected ? format(selected, "dd/MM/yyyy") : "";
    const [inputValue, setInputValue] = React.useState(displayValue);
    const [isFocused, setIsFocused] = React.useState(false);
    React.useEffect(() => {
        if (!isFocused) {
            setInputValue(selected ? format(selected, "dd/MM/yyyy") : "");
        }
    }, [value, isFocused, selected]);
    const handleSelect = (date: Date | undefined) => {
        if (date) {
            const iso = format(date, "yyyy-MM-dd");
            onChange(iso);
            setInputValue(format(date, "dd/MM/yyyy"));
        }
        else {
            onChange("");
            setInputValue("");
        }
        setOpen(false);
    };
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const masked = maskDateInput(e.target.value);
        setInputValue(masked);
        if (masked.length === 10) {
            const parsed = parse(masked, "dd/MM/yyyy", new Date());
            if (isValid(parsed)) {
                onChange(format(parsed, "yyyy-MM-dd"));
            }
        }
    };
    const handleInputBlur = () => {
        setIsFocused(false);
        if (inputValue.length === 0) {
            onChange("");
            return;
        }
        if (inputValue.length === 10) {
            const parsed = parse(inputValue, "dd/MM/yyyy", new Date());
            if (isValid(parsed)) {
                onChange(format(parsed, "yyyy-MM-dd"));
                return;
            }
        }
        setInputValue(selected ? format(selected, "dd/MM/yyyy") : "");
    };
    return (<div className={cn("relative flex items-center", className)}>
      <Input value={inputValue} onChange={handleInputChange} onFocus={() => setIsFocused(true)} onBlur={handleInputBlur} placeholder={placeholder} disabled={disabled} inputMode="numeric" maxLength={10} className="pr-9 h-9"/>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="icon" disabled={disabled} className="absolute right-0 h-9 w-9 text-muted-foreground hover:text-foreground">
            <CalendarIcon className="h-4 w-4"/>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="end" sideOffset={4}>
          <Calendar mode="single" locale={ptBR} selected={selected} onSelect={handleSelect} captionLayout="dropdown" defaultMonth={selected} fromYear={1900} toYear={new Date().getFullYear()} className="[--cell-size:3rem] p-3 [&_.rdp-month]:gap-2 [&_.rdp-week]:mt-1.5 [&_.rdp-weekdays]:mb-1.5 [&_.rdp-month_caption]:mb-2 [&_.rdp-day]:px-1 [&_.rdp-day]:py-0.5 [&_.rdp-weekday]:px-1"/>
        </PopoverContent>
      </Popover>
    </div>);
}
