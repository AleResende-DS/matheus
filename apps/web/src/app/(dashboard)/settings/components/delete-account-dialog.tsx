"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/auth-context";
interface DeleteAccountDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}
type Step = "explain" | "confirm";
export function DeleteAccountDialog({ open, onOpenChange }: DeleteAccountDialogProps) {
    const router = useRouter();
    const { user, logout } = useAuth();
    const [step, setStep] = useState<Step>("explain");
    const [acknowledged, setAcknowledged] = useState(false);
    const [confirmEmail, setConfirmEmail] = useState("");
    const [reason, setReason] = useState("");
    const [submitting, setSubmitting] = useState(false);
    function resetState() {
        setStep("explain");
        setAcknowledged(false);
        setConfirmEmail("");
        setReason("");
        setSubmitting(false);
    }
    function handleOpenChange(next: boolean) {
        if (!next) {
            resetState();
        }
        onOpenChange(next);
    }
    function handleContinue() {
        setStep("confirm");
    }
    function handleBack() {
        setStep("explain");
    }
    const emailMatches = !!user?.email && confirmEmail.trim().toLowerCase() === user.email.toLowerCase();
    async function handleConfirmDelete() {
        if (!emailMatches)
            return;
        setSubmitting(true);
        try {
            const result = await api.requestAccountDeletion({
                confirmEmail: confirmEmail.trim(),
                reason: reason.trim() ? reason.trim() : undefined,
            });
            if (result.billingSyncPending) {
                toast.warning("Conta marcada para exclusão, mas sua renovação ainda não foi confirmada junto ao provedor de pagamento. Se persistir, entre em contato com o suporte.", { duration: 12000 });
            }
            else {
                toast.success("Conta marcada para exclusão. Você pode cancelar em até 14 dias fazendo login novamente.");
            }
            onOpenChange(false);
            resetState();
            try {
                await logout();
            }
            catch {
            }
            router.push("/login?deleted=true");
        }
        catch (err) {
            const message = err instanceof Error ? err.message : "Erro ao solicitar exclusão";
            toast.error(message);
            setSubmitting(false);
        }
    }
    return (<AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent className="max-w-lg">
        {step === "explain" ? (<>
            <AlertDialogHeader>
              <AlertDialogTitle>Excluir minha conta</AlertDialogTitle>
              <AlertDialogDescription asChild>
                <div className="space-y-3 text-sm">
                  <p>
                    Esta ação é séria. Antes de continuar, entenda o que acontece quando você
                    solicita a exclusão da sua conta:
                  </p>
                  <ul className="list-disc pl-5 space-y-1.5">
                    <li>
                      Você terá <strong>14 dias</strong> para mudar de ideia. Durante esse
                      período, a conta continua acessível e o botão "Cancelar exclusão"
                      aparecerá no topo de todas as páginas.
                    </li>
                    <li>
                      Após os 14 dias, seus dados pessoais, credenciais e sessões serão
                      <strong> anonimizados permanentemente</strong> e o acesso será encerrado.
                    </li>
                    <li>
                      Seus prontuários médicos serão mantidos por{" "}
                      <strong>20 anos</strong> conforme exigido pela{" "}
                      <strong>Resolução CFM 2.314/2022</strong>. O vínculo
                      com sua identidade profissional é removido, mas o
                      conteúdo clínico permanece íntegro por obrigação
                      legal — acesso pós-exclusão só via requisição
                      judicial ou auditoria do conselho.
                    </li>
                    <li>
                      Sua assinatura será configurada para <strong>não renovar</strong>. Se
                      você cancelar a exclusão dentro do prazo, a renovação é restaurada
                      automaticamente.
                    </li>
                  </ul>
                </div>
              </AlertDialogDescription>
            </AlertDialogHeader>

            <div className="flex items-start gap-3 rounded-md border bg-muted/30 p-3">
              <Checkbox id="delete-account-acknowledge" checked={acknowledged} onCheckedChange={(v) => setAcknowledged(v === true)} className="mt-0.5"/>
              <Label htmlFor="delete-account-acknowledge" className="text-sm leading-relaxed cursor-pointer font-normal">
                Entendo que meus prontuários serão anonimizados e mantidos por 20 anos conforme CFM.
              </Label>
            </div>

            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <Button type="button" variant="destructive" onClick={handleContinue} disabled={!acknowledged}>
                Continuar
              </Button>
            </AlertDialogFooter>
          </>) : (<>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
              <AlertDialogDescription>
                Para confirmar, digite seu email exatamente como cadastrado:{" "}
                <strong className="break-all">{user?.email ?? ""}</strong>
              </AlertDialogDescription>
            </AlertDialogHeader>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="delete-account-email">Email de confirmação</Label>
                <Input id="delete-account-email" type="email" autoComplete="off" placeholder="seu@email.com" value={confirmEmail} onChange={(e) => setConfirmEmail(e.target.value)} disabled={submitting}/>
              </div>

              <div className="space-y-2">
                <Label htmlFor="delete-account-reason">Motivo (opcional)</Label>
                <Textarea id="delete-account-reason" placeholder="Conte-nos, se quiser, por que está saindo. Seu feedback nos ajuda a melhorar." value={reason} onChange={(e) => setReason(e.target.value)} rows={3} maxLength={500} disabled={submitting}/>
              </div>
            </div>

            <AlertDialogFooter>
              <Button type="button" variant="outline" onClick={handleBack} disabled={submitting}>
                Voltar
              </Button>
              <Button type="button" variant="destructive" onClick={handleConfirmDelete} disabled={!emailMatches || submitting} className="bg-destructive hover:bg-destructive/90">
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                Excluir definitivamente
              </Button>
            </AlertDialogFooter>
          </>)}
      </AlertDialogContent>
    </AlertDialog>);
}
