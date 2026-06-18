"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LayoutDashboard, PanelLeftClose, PanelLeftOpen, Stethoscope, Users, } from "lucide-react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
interface NavigationRailProps {
    widthPx: number;
    isCollapsed: boolean;
    onToggleCollapsed: () => void;
}
type RailItem = {
    title: string;
    href: string;
    icon: React.ElementType;
    match?: "exact" | "prefix";
};
const railItems: RailItem[] = [
    {
        title: "Dashboard",
        href: "/dashboard",
        icon: LayoutDashboard,
        match: "exact",
    },
    {
        title: "Pacientes",
        href: "/patients",
        icon: Users,
        match: "prefix",
    },
    {
        title: "Consultas",
        href: "/consultations",
        icon: Stethoscope,
        match: "prefix",
    },
];
function isActivePath(pathname: string | null, href: string, match: "exact" | "prefix" = "prefix") {
    if (!pathname)
        return false;
    if (match === "exact")
        return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
}
export function NavigationRail({ widthPx, isCollapsed, onToggleCollapsed, }: NavigationRailProps) {
    const pathname = usePathname();
    const [isHoveringTop, setIsHoveringTop] = useState(false);
    return (<TooltipProvider delayDuration={0}>
      <div className="flex flex-col pt-2 border-r border-sidebar-border cursor-pointer" style={{ width: widthPx, minWidth: widthPx }} onClick={onToggleCollapsed} aria-label="Navegação">
        
        <Tooltip>
          <TooltipTrigger asChild>
            <Button type="button" variant="ghost" className={cn("h-9 w-10 mx-[6px] justify-center px-0 transition-all duration-150 hover:bg-foreground/[0.06] hover:scale-105 active:scale-95", !isCollapsed && "text-foreground")} onClick={(e) => {
            e.stopPropagation();
            onToggleCollapsed();
        }} onMouseEnter={() => setIsHoveringTop(true)} onMouseLeave={() => setIsHoveringTop(false)} aria-label={isCollapsed ? "Abrir menu" : "Recolher menu"}>
              {isCollapsed ? (isHoveringTop ? (<PanelLeftOpen className="h-4 w-4"/>) : (<Logo size="lg" showText={false}/>)) : (<PanelLeftClose className="h-4 w-4"/>)}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right">
            {isCollapsed ? "Abrir menu" : "Recolher menu"}
          </TooltipContent>
        </Tooltip>

        <div className="my-1"/>

        
        <div className="flex flex-col">
          {railItems.map((item) => {
            const active = isActivePath(pathname, item.href, item.match);
            const Icon = item.icon;
            return (<Tooltip key={item.href}>
                <TooltipTrigger asChild>
                  <Button asChild variant="ghost" size="icon" className={cn("group relative h-9 w-10 mx-[6px] mb-1.5 justify-center px-0 transition-all duration-150 hover:bg-foreground/[0.06] hover:scale-105 active:scale-95", active &&
                    "bg-sidebar-primary/10 text-foreground shadow-[inset_0_0_0_1px_oklch(var(--sidebar-primary)/0.16)] before:absolute before:left-0 before:top-1/2 before:h-4 before:w-[2px] before:-translate-y-1/2 before:rounded-r-full before:bg-sidebar-primary/70 hover:bg-sidebar-primary/15")} onClick={(e) => e.stopPropagation()}>
                    <Link href={item.href} aria-label={item.title} aria-current={active ? "page" : undefined} onClick={(e) => {
                    e.stopPropagation();
                    if (isCollapsed)
                        onToggleCollapsed();
                }}>
                      <Icon className={cn("h-4 w-4 transition-colors", active ? "text-sidebar-primary" : "text-foreground")}/>
                    </Link>
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="right">{item.title}</TooltipContent>
              </Tooltip>);
        })}
        </div>

        
        <div className="flex-1" aria-hidden="true"/>

      </div>
    </TooltipProvider>);
}
