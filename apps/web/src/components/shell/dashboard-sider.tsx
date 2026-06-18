"use client";
import { cn } from "@/lib/utils";
import { NavigationRail } from "@/components/shell/navigation-rail";
import { SecondarySidebar } from "@/components/shell/secondary-sidebar";
import { SiderFooter } from "@/components/shell/sider-footer";
const SIDER_EXPANDED_W = 324;
const RAIL_W = 52;
const CONTENT_W = 272;
interface DashboardSiderProps {
    isCollapsed: boolean;
    onToggleCollapsed: () => void;
}
export function DashboardSider({ isCollapsed, onToggleCollapsed, }: DashboardSiderProps) {
    return (<aside className={cn("h-full overflow-hidden bg-sidebar flex flex-col transition-[width] duration-200 ease-in-out", isCollapsed ? "w-[52px]" : "w-[324px]")} style={{
            width: isCollapsed ? `${RAIL_W}px` : `${SIDER_EXPANDED_W}px`,
        } as any} aria-label="Menu lateral">
      
      <div className="flex-1 flex overflow-hidden border-b border-sidebar-border">
        <NavigationRail widthPx={RAIL_W} isCollapsed={isCollapsed} onToggleCollapsed={onToggleCollapsed}/>

        <SecondarySidebar widthPx={CONTENT_W} isCollapsed={isCollapsed}/>
      </div>

      
      <SiderFooter railWidthPx={RAIL_W} isCollapsed={isCollapsed}/>
    </aside>);
}
