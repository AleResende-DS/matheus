"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/auth-context";
import { api } from "@/lib/api";
export default function AdminLayout({ children, }: {
    children: React.ReactNode;
}) {
    const { user, isLoading } = useAuth();
    const router = useRouter();
    const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
    useEffect(() => {
        if (isLoading || !user)
            return;
        api.checkIsAdmin().then(({ isAdmin }) => {
            setIsAdmin(isAdmin);
            if (!isAdmin) {
                router.replace("/dashboard");
            }
        }).catch(() => {
            router.replace("/dashboard");
        });
    }, [isLoading, user, router]);
    if (isLoading || isAdmin === null) {
        return (<div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin"/>
      </div>);
    }
    if (!isAdmin) {
        return null;
    }
    return <>{children}</>;
}
