"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Mail, CheckCircle2, AlertCircle } from "lucide-react";
import { Logo } from "@/components/logo";
import { AuthCard } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api, ApiError } from "@/lib/api";
export default function ForgotPasswordPage() {
    const [email, setEmail] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);
        try {
            await api.forgotPassword(email);
            setIsSuccess(true);
        }
        catch (err) {
            if (err instanceof ApiError) {
                setError(err.message);
            }
            else {
                setError("Ocorreu um erro ao processar sua solicitação. Tente novamente.");
            }
        }
        finally {
            setIsLoading(false);
        }
    };
    const handleReset = () => {
        setIsSuccess(false);
        setError(null);
        setEmail("");
    };
    return (<div className="min-h-screen flex flex-col items-center justify-center p-4 md:p-8">
      <div className="w-full max-w-sm space-y-8">
        <div className="flex justify-center">
          <Link href="/login">
            <Logo size="lg"/>
          </Link>
        </div>

        <AuthCard>
          {!isSuccess ? (<>
              <CardHeader className="space-y-1 text-center pb-6">
                <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                  <Mail className="h-8 w-8 text-primary"/>
                </div>
                <CardTitle className="text-2xl">Recuperar senha</CardTitle>
                <CardDescription>
                  Digite seu email para receber o link de recuperação
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" type="email" placeholder="seu@email.com" value={email} onChange={(e) => setEmail(e.target.value)} required className="h-11" disabled={isLoading}/>
                  </div>

                  {error && (<div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                      <AlertCircle className="h-4 w-4 flex-shrink-0"/>
                      <span>{error}</span>
                    </div>)}

                  <Button type="submit" size="lg" className="w-full" disabled={!email} loading={isLoading} loadingText="Enviando...">
                    Enviar link de recuperação
                  </Button>
                </form>

                <div className="text-center">
                  <Link href="/login" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
                    <ArrowLeft className="h-4 w-4"/>
                    Voltar para login
                  </Link>
                </div>
              </CardContent>
            </>) : (<>
              <CardHeader className="space-y-1 text-center pb-6">
                <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-success/10 flex items-center justify-center animate-in fade-in duration-500">
                  <CheckCircle2 className="h-8 w-8 text-success"/>
                </div>
                <CardTitle className="text-2xl">Email enviado!</CardTitle>
                <CardDescription className="text-base">
                  Verifique sua caixa de entrada
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="text-center space-y-4">
                  <p className="text-muted-foreground">
                    Se uma conta existir com o email{" "}
                    <span className="font-medium text-foreground">{email}</span>,
                    você receberá um link de recuperação.
                  </p>
                  <div className="p-4 rounded-lg bg-muted/50 text-sm text-muted-foreground space-y-2">
                    <p>
                      <strong>Não recebeu o email?</strong>
                    </p>
                    <ul className="text-left list-disc list-inside space-y-1">
                      <li>Verifique sua pasta de spam</li>
                      <li>Confirme se digitou o email corretamente</li>
                      <li>
                        Aguarde alguns minutos e{" "}
                        <button onClick={handleReset} className="text-primary hover:underline font-medium">
                          tente novamente
                        </button>
                      </li>
                    </ul>
                  </div>
                  <Link href="/login">
                    <Button variant="outline" className="w-full">
                      <ArrowLeft className="h-4 w-4 mr-2"/>
                      Voltar para login
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </>)}
        </AuthCard>
      </div>
    </div>);
}
