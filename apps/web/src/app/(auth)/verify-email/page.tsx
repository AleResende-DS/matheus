"use client";
import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Mail } from "lucide-react";
import { Logo } from "@/components/logo";
import { AuthCard } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
function VerifyEmailContent() {
    const searchParams = useSearchParams();
    const email = searchParams?.get("email");
    return (<div className="min-h-screen flex flex-col items-center justify-center p-4 md:p-8">
      <div className="w-full max-w-sm space-y-8">
        <div className="flex justify-center">
          <Link href="/login">
            <Logo size="lg"/>
          </Link>
        </div>

        <AuthCard>
          <CardHeader className="space-y-1 text-center pb-6">
            <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
              <Mail className="h-8 w-8 text-primary"/>
            </div>
            <CardTitle className="text-2xl">Confirme seu email</CardTitle>
            <CardDescription className="text-base">
              Verifique sua caixa de entrada
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            <div className="text-center space-y-4">
              <p className="text-muted-foreground">
                Enviamos um link de confirmação para{" "}
                {email ? (<span className="font-medium text-foreground">{email}</span>) : ("o seu email")}
                . Clique no link para ativar sua conta.
              </p>

              <div className="p-4 rounded-lg bg-muted/50 text-sm text-muted-foreground space-y-2">
                <p><strong>Não recebeu o email?</strong></p>
                <ul className="text-left list-disc list-inside space-y-1">
                  <li>Verifique sua pasta de spam</li>
                  <li>Confirme se digitou o email corretamente</li>
                  <li>O link expira em 24 horas</li>
                </ul>
              </div>
            </div>

            <Link href="/login" className="block">
              <Button variant="outline" className="w-full">
                <ArrowLeft className="h-4 w-4 mr-2"/>
                Voltar para login
              </Button>
            </Link>
          </CardContent>
        </AuthCard>
      </div>
    </div>);
}
export default function VerifyEmailPage() {
    return (<Suspense>
      <VerifyEmailContent />
    </Suspense>);
}
