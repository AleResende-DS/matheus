"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { pushDataLayer } from "@/lib/analytics/gtm";
export function PageViewTracker() {
    const pathname = usePathname();
    useEffect(() => {
        pushDataLayer("PageView");
    }, [pathname]);
    return null;
}
