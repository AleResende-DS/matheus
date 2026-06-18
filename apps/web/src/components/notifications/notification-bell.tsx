"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger, } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, } from "@/components/ui/tooltip";
import { api } from "@/lib/api";
import type { Notification } from "@/types/notification";
import { cn } from "@/lib/utils";
interface NotificationBellProps {
    isCollapsed?: boolean;
    onNotificationAction?: (type: string) => void;
}
function formatRelativeTime(dateStr: string): string {
    const now = Date.now();
    const date = new Date(dateStr).getTime();
    const diffMs = now - date;
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1)
        return "Agora";
    if (diffMin < 60)
        return `${diffMin}min`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24)
        return `${diffHours}h`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7)
        return `${diffDays}d`;
    return new Date(dateStr).toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "short",
    });
}
export function NotificationBell({ isCollapsed, onNotificationAction, }: NotificationBellProps) {
    const [open, setOpen] = useState(false);
    const queryClient = useQueryClient();
    const { data: count = 0 } = useQuery({
        queryKey: ["notifications", "unread-count"],
        queryFn: () => api.getUnreadCount(),
    });
    const { data: notifications = [] } = useQuery({
        queryKey: ["notifications"],
        queryFn: () => api.getNotifications(),
        enabled: open,
    });
    const invalidateAll = () => {
        queryClient.invalidateQueries({ queryKey: ["notifications"] });
        queryClient.invalidateQueries({ queryKey: ["notifications", "unread-count"] });
    };
    const optimisticDismiss = (id: string) => {
        queryClient.setQueryData<Notification[]>(["notifications"], (old) => old?.filter((n) => n.id !== id));
        queryClient.setQueryData<number>(["notifications", "unread-count"], (old) => old != null ? Math.max(0, old - 1) : 0);
    };
    const optimisticDismissAll = () => {
        queryClient.setQueryData<Notification[]>(["notifications"], () => []);
        queryClient.setQueryData<number>(["notifications", "unread-count"], () => 0);
    };
    const { mutate: dismiss } = useMutation({
        mutationFn: (id: string) => api.markNotificationRead(id),
        onMutate: (id) => optimisticDismiss(id),
        onSuccess: invalidateAll,
    });
    const { mutate: dismissAll, isPending: isDismissingAll } = useMutation({
        mutationFn: () => api.markAllNotificationsRead(),
        onMutate: () => optimisticDismissAll(),
        onSuccess: invalidateAll,
    });
    if (count === 0 && !open)
        return null;
    const unreadNotifications = (notifications as Notification[]).filter((n) => !n.readAt);
    const handleNotificationClick = (n: Notification) => {
        onNotificationAction?.(n.type);
        setOpen(false);
    };
    const handleDismiss = (e: React.MouseEvent, id: string) => {
        e.stopPropagation();
        dismiss(id);
    };
    const trigger = (<Button variant="ghost" className={cn("group relative antialiased h-9 mb-1.5 rounded-md transition-all duration-150 hover:bg-foreground/[0.08]", isCollapsed
            ? "mx-[6px] w-10 justify-center px-0 hover:scale-105 active:scale-95"
            : "mx-0 w-full justify-start px-3 gap-2 hover:scale-[1.02] active:scale-[0.98]")}>
      <span className="relative shrink-0">
        <Bell className="h-4 w-4"/>
        {count > 0 && (<span className="absolute -top-1.5 -right-1.5 h-4 min-w-4 rounded-full bg-primary text-[10px] font-bold text-primary-foreground flex items-center justify-center px-0.5">
            {count > 9 ? "9+" : count}
          </span>)}
      </span>
      {!isCollapsed && <span className="whitespace-nowrap">Notificações</span>}
    </Button>);
    return (<TooltipProvider delayDuration={0}>
      <Popover open={open} onOpenChange={setOpen}>
        {isCollapsed ? (<Tooltip>
            <TooltipTrigger asChild>
              <PopoverTrigger asChild>{trigger}</PopoverTrigger>
            </TooltipTrigger>
            <TooltipContent side="right">Notificações</TooltipContent>
          </Tooltip>) : (<PopoverTrigger asChild>{trigger}</PopoverTrigger>)}
        <PopoverContent side="right" align="end" className="w-80 p-0">
          
          <div className="flex items-center justify-between px-4 py-3 border-b">
            <p className="text-sm font-semibold">Notificações</p>
            {unreadNotifications.length > 0 && (<Button variant="ghost" size="sm" className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground gap-1.5" onClick={() => dismissAll()} disabled={isDismissingAll}>
                <CheckCheck className="h-3.5 w-3.5"/>
                Ler todas
              </Button>)}
          </div>

          
          <div className="max-h-80 overflow-y-auto">
            {unreadNotifications.length === 0 ? (<EmptyState />) : (unreadNotifications.map((n) => (<NotificationItem key={n.id} notification={n} onClick={() => handleNotificationClick(n)} onDismiss={(e) => handleDismiss(e, n.id)}/>)))}
          </div>
        </PopoverContent>
      </Popover>
    </TooltipProvider>);
}
function NotificationItem({ notification: n, onClick, onDismiss, }: {
    notification: Notification;
    onClick: () => void;
    onDismiss: (e: React.MouseEvent) => void;
}) {
    return (<div role="button" tabIndex={0} className={cn("group/item w-full text-left px-4 py-3 transition-colors border-b last:border-b-0 cursor-pointer", "hover:bg-muted/50 active:bg-muted/70")} onClick={onClick} onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick();
            }
        }}>
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-sm font-medium text-foreground truncate">
              {n.title}
            </p>
            <span className="text-[11px] text-muted-foreground shrink-0">
              {formatRelativeTime(n.createdAt)}
            </span>
          </div>
          <p className="text-xs mt-0.5 text-muted-foreground line-clamp-2 leading-relaxed">
            {n.body}
          </p>
        </div>

        
        <button className="shrink-0 mt-0.5 p-1 rounded-md opacity-0 group-hover/item:opacity-100 transition-opacity hover:bg-muted" onClick={onDismiss} title="Dispensar">
          <X className="h-3.5 w-3.5 text-muted-foreground"/>
        </button>
      </div>
    </div>);
}
function EmptyState() {
    return (<div className="flex flex-col items-center justify-center py-10 px-6">
      <div className="h-10 w-10 rounded-full bg-muted/50 flex items-center justify-center mb-3">
        <Bell className="h-5 w-5 text-muted-foreground/50"/>
      </div>
      <p className="text-sm font-medium text-foreground/70">Tudo em dia!</p>
      <p className="text-xs text-muted-foreground mt-0.5">
        Nenhuma notificação pendente.
      </p>
    </div>);
}
