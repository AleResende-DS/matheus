"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { Loader2 } from "lucide-react";
export default function AuthCallbackPage() {
    const router = useRouter();
    const [error, setError] = useState<string | null>(null);
    useEffect(() => {
        const handleCallback = async () => {
            try {
                const sessionData = await authClient.getSession();
                if (!sessionData.data?.session || !sessionData.data?.user) {
                    setError("Falha na autenticação. Tente novamente.");
                    setTimeout(() => router.push("/login"), 3000);
                    return;
                }
                router.replace("/consultations");
            }
            catch (err) {
                console.error("Auth callback error:", err);
                setError("Erro ao processar autenticação. Redirecionando...");
                setTimeout(() => router.push("/login"), 3000);
            }
        };
        handleCallback();
    }, [router]);
    if (error) {
        return (<div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <p className="text-destructive">{error}</p>
          <p className="text-muted-foreground text-sm">Redirecionando para login...</p>
        </div>
      </div>);
    }
    return (<div className="min-h-screen flex items-center justify-center">
      <div className="text-center space-y-4">
        <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary"/>
        <p className="text-muted-foreground">Autenticando...</p>
      </div>
    </div>);
}
