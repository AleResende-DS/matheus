"use client";
import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Eye, EyeOff, AlertCircle } from "lucide-react";
import { Logo } from "@/components/logo";
import { AuthCard } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/auth-context";
import { authClient } from "@/lib/auth-client";
import { api } from "@/lib/api";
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
function RegisterForm() {
    const { register } = useAuth();
    const searchParams = useSearchParams();
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [socialLoading, setSocialLoading] = useState<"google" | "apple" | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [referralCode, setReferralCode] = useState<string | null>(null);
    const [acceptedTerms, setAcceptedTerms] = useState(false);
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        phone: "",
        password: "",
        confirmPassword: "",
        gender: "DR",
    });
    useEffect(() => {
        const ref = searchParams?.get("ref");
        if (ref) {
            setReferralCode(ref);
            document.cookie = `mw_ref=${ref}; path=/; max-age=${60 * 60 * 24 * 30}; SameSite=Lax`;
        }
        else {
            const match = document.cookie.match(/(?:^|;\s*)mw_ref=([^;]+)/);
            if (match)
                setReferralCode(match[1]);
        }
    }, [searchParams]);
    const handleSocialSignUp = async (provider: "google" | "apple") => {
        setError(null);
        setSocialLoading(provider);
        try {
            const frontendUrl = window.location.origin;
            const { error } = await authClient.signIn.social({
                provider,
                callbackURL: `${frontendUrl}/auth/callback`,
            });
            if (error) {
                setError(error.message || `Erro ao continuar com ${provider === "google" ? "Google" : "Apple"}`);
            }
        }
        catch (err) {
            setError(err instanceof Error ? err.message : `Erro ao continuar com ${provider === "google" ? "Google" : "Apple"}`);
        }
        finally {
            setSocialLoading(null);
        }
    };
    const updateFormData = (field: string, value: string) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
        setError(null);
    };
    const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const digits = e.target.value.replace(/\D/g, "").slice(0, 11);
        let masked = digits;
        if (digits.length > 7) {
            masked = `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
        }
        else if (digits.length > 2) {
            masked = `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
        }
        else if (digits.length > 0) {
            masked = `(${digits}`;
        }
        updateFormData("phone", masked);
    };
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);
        try {
            await register({
                name: formData.name,
                email: formData.email,
                password: formData.password,
                gender: formData.gender || undefined,
                phone: formData.phone || undefined,
            });
            if (referralCode) {
                try {
                    await api.claimReferral(referralCode);
                    document.cookie = "mw_ref=; path=/; max-age=0";
                }
                catch {
                }
            }
        }
        catch (err) {
            setError(err instanceof Error ? err.message : "Erro ao criar conta");
        }
        finally {
            setIsLoading(false);
        }
    };
    const isFormValid = formData.name &&
        formData.email &&
        formData.gender &&
        formData.password &&
        formData.password.length >= 8 &&
        formData.password === formData.confirmPassword &&
        acceptedTerms;
    return (<div className="min-h-screen flex flex-col items-center justify-center p-4 md:p-6 text-sm">
      <div className="w-full max-w-md space-y-8">
        <div className="flex justify-center">
          <Link href="/login">
            <Logo size="lg"/>
          </Link>
        </div>

        
        <AuthCard className="mb-6">
          <CardContent className="pt-6 space-y-4">
            <p className="text-sm text-center text-muted-foreground mb-4">
              Cadastre-se rapidamente com sua conta
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Button type="button" variant="outline" onClick={() => handleSocialSignUp("google")} disabled={isLoading || socialLoading !== null}>
                {socialLoading === "google" ? (<span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"/>) : (<>
                    <GoogleIcon className="h-4 w-4 mr-2"/>
                    Google
                  </>)}
              </Button>
              <Button type="button" variant="outline" onClick={() => handleSocialSignUp("apple")} disabled={isLoading || socialLoading !== null}>
                {socialLoading === "apple" ? (<span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"/>) : (<>
                    <AppleIcon className="h-4 w-4 mr-2"/>
                    Apple
                  </>)}
              </Button>
            </div>
            <p className="text-xs text-center text-muted-foreground">
              Ao continuar, você concorda com os{" "}
              <Link href="/terms" target="_blank" className="text-primary hover:underline">
                Termos de Uso
              </Link>{" "}
              e a{" "}
              <Link href="/privacy" target="_blank" className="text-primary hover:underline">
                Política de Privacidade
              </Link>
            </p>
          </CardContent>
        </AuthCard>

        
        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t"/>
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-2 text-muted-foreground">ou preencha o formulário</span>
          </div>
        </div>

        <AuthCard>
          <CardHeader className="space-y-1 pb-6">
            <CardTitle className="text-2xl">Crie sua conta</CardTitle>
            <CardDescription>
              Preencha seus dados para começar a usar o YourBrand.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {referralCode && (<div className="rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-800 mb-4">
                Você foi convidado por um colega — <strong>30% de desconto</strong> na primeira mensalidade será aplicado automaticamente.
              </div>)}

            {error && (<div className="flex items-center gap-2 p-4 text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg">
                <AlertCircle className="h-4 w-4 flex-shrink-0"/>
                <p>{error}</p>
              </div>)}

            <form onSubmit={handleSubmit} onKeyDown={(e) => {
            if (e.key === "Enter" && e.target instanceof HTMLInputElement) {
                e.preventDefault();
                handleSubmit(e);
            }
        }} className="space-y-4">
              <div className="grid gap-4" style={{ gridTemplateColumns: "auto 1fr" }}>
                <div className="space-y-2">
                  <Label htmlFor="gender">Título</Label>
                  <Select value={formData.gender} onValueChange={(v) => { updateFormData("gender", v); }}>
                    <SelectTrigger id="gender" className="h-11 w-[72px]">
                      <SelectValue placeholder="Dr."/>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="DR">Dr.</SelectItem>
                      <SelectItem value="DRA">Dra.</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="name">Nome Completo</Label>
                  <Input id="name" placeholder="João Silva" value={formData.name} onChange={(e) => updateFormData("name", e.target.value)} className="h-11"/>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" placeholder="joao@clinica.com" value={formData.email} onChange={(e) => updateFormData("email", e.target.value)} className="h-11"/>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">
                    WhatsApp{" "}
                    <span className="text-muted-foreground font-normal">(opcional)</span>
                  </Label>
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center text-sm text-muted-foreground border-r border-border pr-2 select-none">
                      +55
                    </div>
                    <Input id="phone" type="tel" placeholder="(11) 99999-9999" value={formData.phone} onChange={handlePhoneChange} className="h-11 pl-[52px]"/>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="password">Senha</Label>
                  <div className="relative">
                    <Input id="password" type={showPassword ? "text" : "password"} placeholder="••••••••" value={formData.password} onChange={(e) => updateFormData("password", e.target.value)} className="h-11 pr-10"/>
                    <button type="button" tabIndex={-1} onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                      {showPassword ? <EyeOff className="h-4 w-4"/> : <Eye className="h-4 w-4"/>}
                    </button>
                  </div>
                  {formData.password && formData.password.length < 8 && (<p className="text-xs text-destructive">A senha deve ter pelo menos 8 caracteres</p>)}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirmar Senha</Label>
                  <div className="relative">
                    <Input id="confirmPassword" type={showConfirmPassword ? "text" : "password"} placeholder="••••••••" value={formData.confirmPassword} onChange={(e) => updateFormData("confirmPassword", e.target.value)} className="h-11 pr-10"/>
                    <button type="button" tabIndex={-1} onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                      {showConfirmPassword ? <EyeOff className="h-4 w-4"/> : <Eye className="h-4 w-4"/>}
                    </button>
                  </div>
                  {formData.confirmPassword && formData.password !== formData.confirmPassword && (<p className="text-xs text-destructive">As senhas não coincidem</p>)}
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Checkbox id="terms" checked={acceptedTerms} onCheckedChange={(v) => setAcceptedTerms(v === true)}/>
                <label htmlFor="terms" className="text-xs text-muted-foreground leading-snug cursor-pointer">
                  Li e concordo com os{" "}
                  <Link href="/terms" target="_blank" className="text-primary hover:underline">
                    Termos de Uso
                  </Link>{" "}
                  e a{" "}
                  <Link href="/privacy" target="_blank" className="text-primary hover:underline">
                    Política de Privacidade
                  </Link>
                </label>
              </div>
              <Button type="submit" disabled={!isFormValid} loading={isLoading} loadingText="Criando conta..." className="w-full">
                Criar conta e continuar
              </Button>
            </form>
          </CardContent>
        </AuthCard>

        <p className="text-center text-muted-foreground">
          Já tem conta?{" "}
          <Link href="/login" className="text-primary hover:text-primary/80 font-medium transition-colors">
            Faça login
          </Link>
        </p>
      </div>
    </div>);
}
export default function RegisterPage() {
    return (<Suspense fallback={null}>
      <RegisterForm />
    </Suspense>);
}
