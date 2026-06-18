"use client";
import * as React from "react";
import { cn } from "@/lib/utils";
export function PageContentCard({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
    return (<div className={cn("flex min-h-full flex-col overflow-hidden rounded-2xl bg-card shadow-md", className)} {...props}/>);
}
export function PageContentCardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
    return (<div className={cn("flex max-h-20 items-center justify-between border-b px-6 py-4", className)} {...props}/>);
}
export function PageContentCardBody({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
    return <div className={cn("flex-1 min-h-0 overflow-hidden", className)} {...props}/>;
}
export function PageContentCardFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
    return <div className={cn("border-t bg-card px-6 py-3", className)} {...props}/>;
}
