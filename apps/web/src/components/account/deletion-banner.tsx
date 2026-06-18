"use client";
import { useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth-context";
import { api } from "@/lib/api";
function computeDaysRemaining(scheduledAt: string): number {
    const scheduled = new Date(scheduledAt).getTime();
    const now = Date.now();
    const diffMs = scheduled - now;
    if (diffMs <= 0)
        return 0;
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}
export function DeletionBanner() {
    const { user, refreshSession } = useAuth();
    const [cancelling, setCancelling] = useState(false);
    if (!user?.deletionScheduledAt) {
        return null;
    }
    const daysRemaining = computeDaysRemaining(user.deletionScheduledAt);
    async function handleCancel() {
        setCancelling(true);
        try {
            const result = await api.cancelAccountDeletion();
            if (result.subscriptionPermanentlyLost) {
                toast.warning("Exclusão cancelada, mas sua assinatura foi encerrada durante o período de carência. Assine novamente para voltar a usar os recursos pagos.", { duration: 10000 });
            }
            else {
                toast.success("Exclusão cancelada. Bem-vindo(a) de volta.");
            }
            await refreshSession();
        }
        catch (err) {
            const message = err instanceof Error ? err.message : "Erro ao cancelar exclusão";
            toast.error(message);
        }
        finally {
            setCancelling(false);
        }
    }
    const message = daysRemaining > 1
        ? `Sua conta será excluída em ${daysRemaining} dias.`
        : daysRemaining === 1
            ? "Sua conta será excluída em 1 dia."
            : "Sua conta será excluída hoje.";
    return (<div className="bg-destructive text-destructive-foreground">
      <div className="flex flex-col gap-2 px-4 py-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-sm">
          <AlertTriangle className="h-4 w-4 shrink-0"/>
          <span>{message}</span>
        </div>
        <Button type="button" size="sm" variant="secondary" onClick={handleCancel} disabled={cancelling}>
          {cancelling && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
          Cancelar exclusão
        </Button>
      </div>
    </div>);
}
