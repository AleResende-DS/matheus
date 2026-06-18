"use client";
import { useState } from "react";
import { ArrowUpDown, ArrowDown, ArrowUp, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
export type ConsultationOrderValue = "newest" | "oldest" | "favorites";
const ORDER_OPTIONS: Array<{
    value: ConsultationOrderValue;
    label: string;
    icon: React.ComponentType<{
        className?: string;
    }>;
}> = [
    { value: "newest", label: "Mais recentes", icon: ArrowDown },
    { value: "oldest", label: "Mais antigas", icon: ArrowUp },
    { value: "favorites", label: "Favoritas primeiro", icon: Star },
];
const ORDER_LABEL: Record<ConsultationOrderValue, string> = {
    newest: "Mais recentes",
    oldest: "Mais antigas",
    favorites: "Favoritas primeiro",
};
export function ConsultationOrder({ value, onChange, }: {
    value: ConsultationOrderValue;
    onChange: (value: ConsultationOrderValue) => void;
}) {
    const [open, setOpen] = useState(false);
    return (<Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" className="gap-2">
          <ArrowUpDown className="h-4 w-4"/>
          <span className="hidden sm:inline">{ORDER_LABEL[value]}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[240px] p-1">
        <div className="flex flex-col">
          {ORDER_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const isActive = opt.value === value;
            return (<Button key={opt.value} variant={isActive ? "secondary" : "ghost"} className="justify-start gap-2" onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                }}>
                <Icon className="h-4 w-4"/>
                {opt.label}
              </Button>);
        })}
        </div>
      </PopoverContent>
    </Popover>);
}
