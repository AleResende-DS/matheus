import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
const buttonVariants = cva("inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98] [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0", {
    variants: {
        variant: {
            default: "bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm",
            ai: [
                "relative overflow-hidden bg-primary text-primary-foreground",
                "ring-1 ring-primary/20 ring-inset",
                "shadow-[0_12px_36px_-28px_oklch(var(--primary)/0.85)]",
                "hover:bg-primary/95",
                "focus-visible:ring-ring/40",
                "before:pointer-events-none before:absolute before:inset-0",
                "before:opacity-0 hover:before:opacity-100 before:transition-opacity before:duration-200",
                "before:bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.35),transparent_45%),radial-gradient(circle_at_80%_30%,rgba(255,255,255,0.25),transparent_40%)]",
                "[&_svg]:relative [&_svg]:z-10 [&_span]:relative [&_span]:z-10",
            ].join(" "),
            destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-sm",
            outline: "border-2 border-input bg-background hover:bg-muted hover:border-primary/50",
            secondary: "bg-muted text-foreground hover:bg-muted/80 border border-border",
            ghost: "text-foreground hover:bg-muted/80 hover:text-foreground",
            link: "text-primary underline-offset-4 hover:underline",
        },
        size: {
            default: "h-9 px-4 py-2",
            sm: "h-8 rounded-md px-3 text-xs",
            lg: "h-10 rounded-md px-8",
            icon: "h-9 w-9",
        },
    },
    defaultVariants: {
        variant: "default",
        size: "default",
    },
});
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
    asChild?: boolean;
    loading?: boolean;
    loadingText?: string;
}
const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, asChild = false, loading, loadingText, children, disabled, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (<Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} disabled={disabled || loading} {...props}>
        {loading ? (<>
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"/>
            {loadingText || children}
          </>) : (children)}
      </Comp>);
});
Button.displayName = "Button";
export { Button, buttonVariants };
