"use client";
import * as React from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
export function AuthCard({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
    return (<Card className={cn("relative overflow-hidden rounded-2xl border border-border/60 bg-card shadow-2xl ring-1 ring-black/5 dark:ring-white/5", className)} {...props}>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent"/>
      <div className="pointer-events-none absolute -top-24 right-8 h-48 w-48 rounded-full bg-primary/10 blur-3xl"/>
      <div className="relative">{children}</div>
    </Card>);
}
