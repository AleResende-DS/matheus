"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import { ArrowLeft, KeyRound, CheckCircle2, AlertCircle, Eye, EyeOff, Loader2, XCircle } from "lucide-react";
import { Logo } from "@/components/logo";
import { AuthCard } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api, ApiError } from "@/lib/api";
type PageState = "loading" | "valid" | "invalid" | "success";
export default function ResetPasswordPage() {
    const router = useRouter();
    const params = useParams();
    const token = params?.token as string | undefined;
    const [pageState, setPageState] = useState<PageState>("loading");
    const [email, setEmail] = useState("");
    const [errorMessage, setErrorMessage] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    useEffect(() => {
        const validateToken = async () => {
            if (!token) {
                setErrorMessage("Token não encontrado");
                setPageState("invalid");
                return;
            }
            try {
                const result = await api.validateResetToken(token);
                if (result.valid && result.email) {
                    setEmail(result.email);
                    setPageState("valid");
                }
                else {
                    setErrorMessage(result.message || "Token inválido ou expirado");
                    setPageState("invalid");
                }
            }
            catch (err) {
                console.error('[ResetPassword] Error:', err);
                if (err instanceof ApiError) {
                    setErrorMessage(err.message);
                }
                else {
                    setErrorMessage("Token inválido ou expirado");
                }
                setPageState("invalid");
            }
        };
        validateToken();
    }, [token]);
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setFormError(null);
        if (password.length < 8) {
            setFormError("A senha deve ter pelo menos 8 caracteres");
            return;
        }
        if (password !== confirmPassword) {
            setFormError("As senhas não coincidem");
            return;
        }
        setIsSubmitting(true);
        try {
            if (!token) {
                setFormError("Token não encontrado");
                return;
            }
            await api.resetPassword(token, password);
            setPageState("success");
        }
        catch (err) {
            if (err instanceof ApiError) {
                setFormError(err.message);
            }
            else {
                setFormError("Ocorreu um erro ao redefinir a senha. Tente novamente.");
            }
        }
        finally {
            setIsSubmitting(false);
        }
    };
    const getPasswordStrength = () => {
        if (!password)
            return { level: 0, text: "", color: "" };
        let strength = 0;
        if (password.length >= 8)
            strength++;
        if (password.length >= 12)
            strength++;
        if (/[A-Z]/.test(password))
            strength++;
        if (/[0-9]/.test(password))
            strength++;
        if (/[^A-Za-z0-9]/.test(password))
            strength++;
        if (strength <= 2)
            return { level: strength, text: "Fraca", color: "bg-destructive" };
        if (strength <= 3)
            return { level: strength, text: "Média", color: "bg-warning" };
        return { level: strength, text: "Forte", color: "bg-success" };
    };
    const passwordStrength = getPasswordStrength();
    return (<div className="min-h-screen flex flex-col items-center justify-center p-4 md:p-8">
      <div className="w-full max-w-sm space-y-8">
        <div className="flex justify-center">
          <Link href="/login">
            <Logo size="lg"/>
          </Link>
        </div>

        <AuthCard>
          
          {pageState === "loading" && (<>
              <CardHeader className="space-y-1 text-center pb-6">
                <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                  <Loader2 className="h-8 w-8 text-primary animate-spin"/>
                </div>
                <CardTitle className="text-2xl">Validando link</CardTitle>
                <CardDescription>
                  Aguarde enquanto verificamos seu link de recuperação.
                </CardDescription>
              </CardHeader>
            </>)}

          
          {pageState === "invalid" && (<>
              <CardHeader className="space-y-1 text-center pb-6">
                <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center animate-in fade-in duration-500">
                  <XCircle className="h-8 w-8 text-destructive"/>
                </div>
                <CardTitle className="text-2xl">Link inválido</CardTitle>
                <CardDescription className="text-base">
                  {errorMessage}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 rounded-lg bg-muted/50 text-sm text-muted-foreground text-center">
                  <p>O link pode ter expirado ou já foi utilizado.</p>
                  <p className="mt-2">Solicite um novo para continuar.</p>
                </div>
                <Link href="/forgot-password" className="block">
                  <Button className="w-full">
                    Solicitar novo link
                  </Button>
                </Link>
                <Link href="/login" className="block">
                  <Button variant="outline" className="w-full">
                    <ArrowLeft className="h-4 w-4 mr-2"/>
                    Voltar para login
                  </Button>
                </Link>
              </CardContent>
            </>)}

          
          {pageState === "valid" && (<>
              <CardHeader className="space-y-1 text-center pb-6">
                <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                  <KeyRound className="h-8 w-8 text-primary"/>
                </div>
                <CardTitle className="text-2xl">Nova senha</CardTitle>
                <CardDescription>
                  Digite sua nova senha para a conta{" "}
                  <span className="font-medium text-foreground">{email}</span>
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="password">Nova senha</Label>
                    <div className="relative">
                      <Input id="password" type={showPassword ? "text" : "password"} placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} className="h-11 pr-10" disabled={isSubmitting}/>
                      <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                        {showPassword ? (<EyeOff className="h-4 w-4"/>) : (<Eye className="h-4 w-4"/>)}
                      </button>
                    </div>
                    
                    
                    {password && (<div className="space-y-1.5">
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((i) => (<div key={i} className={`h-1 flex-1 rounded-full transition-colors ${i <= passwordStrength.level
                        ? passwordStrength.color
                        : "bg-muted"}`}/>))}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Força da senha: <span className="font-medium">{passwordStrength.text}</span>
                        </p>
                      </div>)}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">Confirmar nova senha</Label>
                    <div className="relative">
                      <Input id="confirmPassword" type={showConfirmPassword ? "text" : "password"} placeholder="••••••••" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required minLength={8} className="h-11 pr-10" disabled={isSubmitting}/>
                      <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                        {showConfirmPassword ? (<EyeOff className="h-4 w-4"/>) : (<Eye className="h-4 w-4"/>)}
                      </button>
                    </div>
                    {confirmPassword && password !== confirmPassword && (<p className="text-xs text-destructive">As senhas não coincidem</p>)}
                  </div>

                  {formError && (<div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                      <AlertCircle className="h-4 w-4 flex-shrink-0"/>
                      <span>{formError}</span>
                    </div>)}

                  <Button type="submit" size="lg" className="w-full" disabled={isSubmitting || !password || !confirmPassword || password !== confirmPassword}>
                    {isSubmitting ? (<div className="flex items-center gap-2">
                        <div className="h-4 w-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin"/>
                        Redefinindo...
                      </div>) : ("Redefinir senha")}
                  </Button>
                </form>

                <div className="text-center">
                  <Link href="/login" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
                    <ArrowLeft className="h-4 w-4"/>
                    Voltar para login
                  </Link>
                </div>
              </CardContent>
            </>)}

          
          {pageState === "success" && (<>
              <CardHeader className="space-y-1 text-center pb-6">
                <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-success/10 flex items-center justify-center animate-in fade-in duration-500">
                  <CheckCircle2 className="h-8 w-8 text-success"/>
                </div>
                <CardTitle className="text-2xl">Senha redefinida!</CardTitle>
                <CardDescription className="text-base">
                  Sua senha foi alterada com sucesso
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="text-center space-y-4">
                  <p className="text-muted-foreground">
                    Agora você pode fazer login com sua nova senha.
                  </p>
                  <Button className="w-full" size="lg" onClick={() => router.push("/login")}>
                    Ir para login
                  </Button>
                </div>
              </CardContent>
            </>)}
        </AuthCard>
      </div>
    </div>);
}
