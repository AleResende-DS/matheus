"use client";
import * as React from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger, } from "@/components/ui/popover";
interface ComboboxProps {
    options: string[];
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    searchPlaceholder?: string;
    emptyText?: string;
    className?: string;
}
export function Combobox({ options, value, onChange, placeholder = "Selecionar...", searchPlaceholder = "Buscar...", emptyText = "Nenhum resultado.", className, }: ComboboxProps) {
    const [open, setOpen] = React.useState(false);
    const [search, setSearch] = React.useState("");
    return (<Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" role="combobox" aria-expanded={open} className={cn("w-full justify-between font-normal", !value && "text-muted-foreground", className)}>
          <span className="truncate">{value || placeholder}</span>
          <ChevronsUpDown className="ml-1 h-3.5 w-3.5 shrink-0 opacity-50"/>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput placeholder={searchPlaceholder} value={search} onValueChange={setSearch}/>
          <CommandList>
            <CommandEmpty>
              {search.trim() ? (<button className="w-full px-2 py-1.5 text-sm text-left hover:bg-accent rounded-sm" onClick={() => {
                onChange(search.trim());
                setSearch("");
                setOpen(false);
            }}>
                  Usar &quot;{search.trim()}&quot;
                </button>) : (emptyText)}
            </CommandEmpty>
            <CommandGroup>
              {options
            .filter((opt) => !search || opt.toLowerCase().includes(search.toLowerCase()))
            .map((option) => (<CommandItem key={option} onSelect={() => {
                onChange(option);
                setSearch("");
                setOpen(false);
            }}>
                    <Check className={cn("mr-2 h-4 w-4", value === option ? "opacity-100" : "opacity-0")}/>
                    {option}
                  </CommandItem>))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>);
}
