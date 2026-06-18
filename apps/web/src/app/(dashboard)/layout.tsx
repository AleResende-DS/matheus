"use client";
import { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/auth-context";
import { DashboardSider } from "@/components/shell/dashboard-sider";
import { PageContentCard } from "@/components/layout/PageContentCard";
import { TrialBanner } from "@/components/billing/TrialBanner";
import { DeletionBanner } from "@/components/account/deletion-banner";
export default function DashboardLayout({ children, }: {
    children: React.ReactNode;
}) {
    const [isSecondaryCollapsed, setIsSecondaryCollapsed] = useState(false);
    const { isAuthenticated, isLoading } = useAuth();
    const router = useRouter();
    const pathname = usePathname();
    useEffect(() => {
        if (isLoading)
            return;
        if (!isAuthenticated) {
            router.push("/login");
        }
    }, [isLoading, isAuthenticated, router]);
    useEffect(() => {
        const html = document.documentElement;
        html.classList.add("dashboard-scroll-lock");
        document.body.classList.add("dashboard-scroll-lock");
        return () => {
            html.classList.remove("dashboard-scroll-lock");
            document.body.classList.remove("dashboard-scroll-lock");
        };
    }, []);
    if (isLoading) {
        return (<div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin"/>
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </div>);
    }
    if (!isAuthenticated) {
        return null;
    }
    return (<div className={cn("h-screen flex flex-col overflow-hidden bg-background")}>
      
      <DeletionBanner />

      
      {!pathname?.startsWith("/admin") && <TrialBanner />}
      
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <DashboardSider isCollapsed={isSecondaryCollapsed} onToggleCollapsed={() => setIsSecondaryCollapsed((v) => !v)}/>
        <main className="flex-1 min-w-0 min-h-0 overflow-hidden">
          <div className="h-full overflow-y-auto bg-sidebar p-6">
            <PageContentCard className={pathname?.startsWith("/consultations") || pathname?.startsWith("/settings/templates") || pathname?.startsWith("/patients") ? "h-full" : undefined}>
              {children}
            </PageContentCard>
          </div>
        </main>
      </div>
    </div>);
}
