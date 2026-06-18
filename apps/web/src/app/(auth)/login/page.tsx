"use client";
import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, ArrowRight, AlertCircle, CheckCircle2 } from "lucide-react";
import Image from "next/image";
import { toast } from "sonner";
import { AuthCard } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { useAuth } from "@/contexts/auth-context";
import { authClient } from "@/lib/auth-client";
function GoogleIcon({ className }: {
    className?: string;
}) {
    return (<svg className={className} viewBox="0 0 24 24">
      <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
      <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
      <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
    </svg>);
}
function AppleIcon({ className }: {
    className?: string;
}) {
    return (<svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
    </svg>);
}
export default function LoginPage() {
    return (<Suspense>
      <LoginContent />
    </Suspense>);
}
function LoginContent() {
    const { login, isLoading: authLoading, isAuthenticated } = useAuth();
    const router = useRouter();
    const searchParams = useSearchParams();
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [socialLoading, setSocialLoading] = useState<"google" | "apple" | null>(null);
    const [error, setError] = useState<string | null>(null);
    const emailVerified = searchParams?.get("verified") === "true";
    const [formData, setFormData] = useState({
        email: "",
        password: "",
    });
    useEffect(() => {
        if (!authLoading && isAuthenticated) {
            router.replace("/consultations");
        }
    }, [authLoading, isAuthenticated, router]);
    useEffect(() => {
        if (searchParams?.get("deleted") === "true") {
            toast.info("Conta marcada para exclusão. Faça login nos próximos 14 dias para cancelar.");
        }
    }, []);
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setIsLoading(true);
        try {
            await login(formData.email, formData.password);
        }
        catch (err) {
            setError(err instanceof Error ? err.message : "Erro ao fazer login");
        }
        finally {
            setIsLoading(false);
        }
    };
    const handleSocialLogin = async (provider: "google" | "apple") => {
        setError(null);
        setSocialLoading(provider);
        try {
            const frontendUrl = window.location.origin;
            const { error } = await authClient.signIn.social({
                provider,
                callbackURL: `${frontendUrl}/auth/callback`,
            });
            if (error) {
                setError(error.message || `Erro ao fazer login com ${provider === "google" ? "Google" : "Apple"}`);
            }
        }
        catch (err) {
            setError(err instanceof Error ? err.message : `Erro ao fazer login com ${provider === "google" ? "Google" : "Apple"}`);
        }
        finally {
            setSocialLoading(null);
        }
    };
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData((prev) => ({
            ...prev,
            [e.target.id]: e.target.value,
        }));
    };
    if (authLoading) {
        return (<div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin"/>
          <p className="text-muted-foreground">Verificando sessão...</p>
        </div>
      </div>);
    }
    if (isAuthenticated) {
        return (<div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin"/>
          <p className="text-muted-foreground">Redirecionando...</p>
        </div>
      </div>);
    }
    return (<div className="min-h-screen flex items-center justify-center px-4 py-  ">
      <div className="w-full max-w-sm">
        <AuthCard>
          <CardHeader className="text-center space-y-1">
            <div className="mx-auto flex items-center justify-center">
              
              <Image src="/logo-light.svg" alt="YourBrand" width={160} height={160} className="dark:hidden" priority/>
              
              <Image src="/logo-dark.svg" alt="YourBrand" width={160} height={160} className="hidden dark:block" priority/>
            </div>
            <CardDescription className="text-base">
              Inteligência clínica em cada Palavra.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {emailVerified && (<div className="flex items-center gap-2 p-4 text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg">
                <CheckCircle2 className="h-4 w-4 flex-shrink-0"/>
                <p>Email confirmado com sucesso! Faça login para continuar.</p>
              </div>)}
            {error && (<div className="flex items-center gap-2 p-4 text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg">
                <AlertCircle className="h-4 w-4 flex-shrink-0"/>
                <p>{error}</p>
              </div>)}

            
            <div className="space-y-3">
              <Button type="button" variant="outline" size="lg" className="w-full" onClick={() => handleSocialLogin("google")} disabled={isLoading || socialLoading !== null}>
                {socialLoading === "google" ? (<span className="flex items-center gap-2">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"/>
                    Conectando...
                  </span>) : (<span className="flex items-center gap-2">
                    <GoogleIcon className="h-5 w-5"/>
                    Continuar com Google
                  </span>)}
              </Button>

              <Button type="button" variant="outline" size="lg" className="w-full" onClick={() => handleSocialLogin("apple")} disabled={isLoading || socialLoading !== null}>
                {socialLoading === "apple" ? (<span className="flex items-center gap-2">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"/>
                    Conectando...
                  </span>) : (<span className="flex items-center gap-2">
                    <AppleIcon className="h-5 w-5"/>
                    Continuar com Apple
                  </span>)}
              </Button>
            </div>

            
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t"/>
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">ou continue com email</span>
              </div>
            </div>

            <form onSubmit={handleSubmit} onKeyDown={(e) => {
            if (e.key === "Enter" && e.target instanceof HTMLInputElement) {
                e.preventDefault();
                handleSubmit(e);
            }
        }} className="space-y-5">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" placeholder="seu@email.com" required className="h-11" value={formData.email} onChange={handleChange} disabled={isLoading || socialLoading !== null}/>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Senha</Label>
                  <div className="relative">
                    <Input id="password" type={showPassword ? "text" : "password"} placeholder="••••••••" required className="h-11 pr-10" value={formData.password} onChange={handleChange} disabled={isLoading || socialLoading !== null}/>
                    <button type="button" tabIndex={-1} onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                      {showPassword ? <EyeOff className="h-4 w-4"/> : <Eye className="h-4 w-4"/>}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-sm">
                <label className="flex items-center space-x-2 text-muted-foreground cursor-pointer">
                  <Checkbox id="remember"/>
                  <span>Lembrar-me</span>
                </label>
                <Link href="/forgot-password" className="text-primary hover:underline font-medium transition-colors">
                  Esqueceu a senha?
                </Link>
              </div>

              <Button type="submit" size="lg" className="w-full" loading={isLoading} loadingText="Entrando..." disabled={socialLoading !== null}>
                <div className="flex items-center justify-center gap-2">
                  Entrar
                  <ArrowRight className="h-4 w-4"/>
                </div>
              </Button>
            </form>

            <p className="text-center text-sm text-muted-foreground">
              Não tem uma conta?{" "}
              <Link href="/register" className="text-primary hover:underline font-medium transition-colors">
                Cadastre-se
              </Link>
            </p>
          </CardContent>
        </AuthCard>
      </div>
    </div>);
}
