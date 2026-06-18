"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { useState, useMemo } from "react";
import { ChevronRight, Gift, HelpCircle, LogOut, Settings, User, } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, } from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, } from "@/components/ui/tooltip";
import { useAuth } from "@/contexts/auth-context";
import { useBillingSafe } from "@/contexts/billing-context";
import { cn } from "@/lib/utils";
import { SupportHubModal } from "@/components/support/support-hub-modal";
import { ReferralModal } from "@/components/referral/referral-modal";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { useNotificationEvents } from "@/hooks/use-notification-events";
interface SiderFooterProps {
    isCollapsed: boolean;
    railWidthPx: number;
}
export function SiderFooter({ isCollapsed }: SiderFooterProps) {
    const { user, logout } = useAuth();
    const { status: billingStatus } = useBillingSafe();
    const [isSupportOpen, setIsSupportOpen] = useState(false);
    const [isReferralOpen, setIsReferralOpen] = useState(false);
    useNotificationEvents();
    const rawName = user?.name || "Usuário";
    const doctorTitle = user?.gender === "DRA" ? "Dra." : user?.gender === "DR" ? "Dr." : "";
    const userName = doctorTitle && !rawName.startsWith("Dr.") && !rawName.startsWith("Dra.")
        ? `${doctorTitle} ${rawName}`
        : rawName;
    const userEmail = user?.email || "";
    const userAvatarUrl = user?.photoUrl ||
        user?.image ||
        (user?.photo && user.photo.startsWith("http") ? user.photo : undefined);
    const userInitials = useMemo(() => {
        return userName
            .split(" ")
            .map((n) => n[0])
            .join("")
            .slice(0, 2)
            .toUpperCase();
    }, [userName]);
    const badgeInfo = useMemo(() => {
        if (!billingStatus)
            return null;
        const { plan, trial } = billingStatus;
        if (plan.status === 'COMPLIMENTARY') {
            return { text: 'PRO', variant: 'pro' as const };
        }
        if (plan.status === 'ACTIVE' && trial.phase === 'NONE') {
            return { text: 'PRO', variant: 'pro' as const };
        }
        if (trial.phase === 'PHASE_1' || trial.phase === 'PHASE_2') {
            return { text: 'FREE', variant: 'free' as const };
        }
        return null;
    }, [billingStatus]);
    const IconButton = ({ title, children, onClick, href, disabled, }: {
        title: string;
        children: ReactNode;
        onClick?: () => void;
        href?: string;
        disabled?: boolean;
    }) => {
        const btn = href ? (<Button asChild variant="ghost" disabled={disabled} className={cn("antialiased", "group h-9 mb-1.5 rounded-md transition-all duration-150 hover:bg-foreground/[0.08]", isCollapsed
                ? "mx-[6px] w-10 justify-center px-0 hover:scale-105 active:scale-95"
                : "mx-0 w-full justify-start px-3 gap-2 hover:scale-[1.02] active:scale-[0.98]")}>
        <Link href={href} aria-label={title} onClick={(e) => e.stopPropagation()}>
          {children}
        </Link>
      </Button>) : (<Button type="button" variant="ghost" disabled={disabled} className={cn("antialiased", "group h-9 mb-1.5 rounded-md transition-all duration-150 hover:bg-foreground/[0.08]", isCollapsed
                ? "mx-[6px] w-10 justify-center px-0 hover:scale-105 active:scale-95"
                : "mx-0 w-full justify-start px-3 gap-2 hover:scale-[1.02] active:scale-[0.98]")} onClick={(e) => {
                e.stopPropagation();
                onClick?.();
            }}>
        {children}
      </Button>);
        if (!isCollapsed)
            return btn;
        return (<Tooltip>
        <TooltipTrigger asChild>{btn}</TooltipTrigger>
        <TooltipContent side="right">{title}</TooltipContent>
      </Tooltip>);
    };
    return (<TooltipProvider delayDuration={0}>
      <div className={cn("flex flex-col py-2 bg-sidebar", isCollapsed ? "px-0 border-r border-sidebar-border" : "px-[6px]")}>
        
        <NotificationBell isCollapsed={isCollapsed} onNotificationAction={(type) => {
            if (type === "REFERRAL_REWARDED")
                setIsReferralOpen(true);
        }}/>
        <IconButton title="Indique e ganhe" onClick={() => setIsReferralOpen(true)}>
          <div className="relative">
            <Gift className="h-4 w-4 text-violet-500 dark:text-violet-400 group-hover:text-violet-600 dark:group-hover:text-violet-300 transition-colors"/>
            <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-violet-500 animate-pulse"/>
          </div>
          {!isCollapsed && (<span className="whitespace-nowrap font-medium text-violet-500 dark:text-violet-400 group-hover:text-violet-600 dark:group-hover:text-violet-300 transition-colors">Indique e ganhe</span>)}
        </IconButton>

        <IconButton title="Ajuda e suporte" onClick={() => setIsSupportOpen(true)}>
          <HelpCircle className="h-4 w-4 text-foreground group-hover:text-foreground transition-colors"/>
          {!isCollapsed && <span className="whitespace-nowrap text-foreground group-hover:text-foreground transition-colors">Ajuda e suporte</span>}
        </IconButton>

        <IconButton title="Configurações" href="/settings">
          <Settings className="h-4 w-4 text-foreground group-hover:text-foreground transition-colors"/>
          {!isCollapsed && <span className="whitespace-nowrap text-foreground group-hover:text-foreground transition-colors">Configurações</span>}
        </IconButton>

        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className={cn("group/user h-12 rounded-md transition-all duration-150 hover:bg-foreground/[0.08]", isCollapsed
            ? "mx-[6px] w-10 justify-center px-0 hover:scale-105 active:scale-95"
            : "mx-0 w-full justify-start px-2 hover:scale-[1.02] active:scale-[0.98]")} onClick={(e) => e.stopPropagation()} aria-label="Abrir menu do usuário">
              <div className={cn("flex items-center w-full", isCollapsed ? "justify-center" : "gap-2")}>
                <div className="relative shrink-0">
                  <Avatar className={cn("h-[30px] w-[30px]", "border border-primary/20 transition-all duration-150 group-hover/user:border-primary/40 group-hover/user:shadow-[0_0_0_2px_oklch(var(--primary)/0.1)]")}>
                    <AvatarImage src={userAvatarUrl}/>
                    <AvatarFallback className="bg-primary/10 text-primary text-xs font-medium">
                      {userInitials}
                    </AvatarFallback>
                  </Avatar>
                  {badgeInfo && (<span className={cn("absolute -bottom-0.5 left-1/2 -translate-x-1/2", "text-[9px] uppercase leading-none px-1.5 py-0.5", "rounded-full border font-medium", badgeInfo.variant === 'pro'
                ? "bg-amber-100 border-amber-300 text-amber-700"
                : "bg-muted border-border text-muted-foreground")}>
                      {badgeInfo.text}
                    </span>)}
                </div>

                {!isCollapsed && (<>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-left font-medium truncate text-foreground/70 group-hover/user:text-foreground transition-colors">{userName}</p>
                      <p className="text-xs text-left text-foreground/40 group-hover/user:text-foreground/75 font-light transition-colors">{userEmail}</p>
                    </div>
                    <ChevronRight className="h-3 w-3 opacity-60 shrink-0 transition-transform duration-150 group-hover/user:translate-x-0.5"/>
                  </>)}
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="right" className="w-56">
            <DropdownMenuLabel>Minha Conta</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/profile" className="cursor-pointer">
                <User className="mr-2 h-4 w-4"/>
                Perfil
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={logout} className="cursor-pointer text-destructive focus:text-destructive">
              <LogOut className="mr-2 h-4 w-4"/>
              Sair
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <SupportHubModal open={isSupportOpen} onClose={() => setIsSupportOpen(false)}/>
      <ReferralModal open={isReferralOpen} onOpenChange={setIsReferralOpen}/>
    </TooltipProvider>);
}
