"use client";
import * as React from "react";
import * as SwitchPrimitives from "@radix-ui/react-switch";
import { cn } from "@/lib/utils";
const Switch = React.forwardRef<React.ElementRef<typeof SwitchPrimitives.Root>, React.ComponentPropsWithoutRef<typeof SwitchPrimitives.Root>>(({ className, ...props }, ref) => (<SwitchPrimitives.Root className={cn("peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-input transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary data-[state=unchecked]:bg-input", className)} {...props} ref={ref}>
    <SwitchPrimitives.Thumb className={cn("pointer-events-none block h-5 w-5 rounded-full bg-background shadow-none ring-0 transition-transform data-[state=checked]:translate-x-5 data-[state=unchecked]:translate-x-0")}/>
  </SwitchPrimitives.Root>));
Switch.displayName = SwitchPrimitives.Root.displayName;
interface LabelledSwitchProps {
    leftLabel: string;
    rightLabel: string;
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
    className?: string;
}
function LabelledSwitch({ leftLabel, rightLabel, checked, onCheckedChange, className, }: LabelledSwitchProps) {
    return (<button type="button" role="switch" aria-checked={checked} onClick={() => onCheckedChange(!checked)} className={cn("relative inline-flex h-7 items-center rounded-full bg-muted p-0.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30", className)}>
      
      <span className="absolute top-0.5 bottom-0.5 rounded-full bg-zinc-900 transition-all duration-200" style={{
            left: checked ? "50%" : "2px",
            right: checked ? "2px" : "50%",
        }}/>
      
      <span className={cn("relative z-10 px-3 py-0.5 transition-colors duration-200", !checked ? "text-white" : "text-muted-foreground")}>
        {leftLabel}
      </span>
      <span className={cn("relative z-10 px-3 py-0.5 transition-colors duration-200", checked ? "text-white" : "text-muted-foreground")}>
        {rightLabel}
      </span>
    </button>);
}
export { Switch, LabelledSwitch };
