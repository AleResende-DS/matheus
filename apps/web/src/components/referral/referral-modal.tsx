"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Copy, Check, Gift, ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import type { ReferralItem } from "@/types/referral";
interface ReferralModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}
function StatusBadge({ status }: {
    status: ReferralItem["status"];
}) {
    if (status === "REWARDED") {
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Recompensado</Badge>;
    }
    return <Badge variant="secondary">Pendente</Badge>;
}
export function ReferralModal({ open, onOpenChange }: ReferralModalProps) {
    const [copied, setCopied] = useState(false);
    const [showList, setShowList] = useState(false);
    const { data, isLoading } = useQuery({
        queryKey: ["referral", "me"],
        queryFn: () => api.getReferralData(),
        enabled: open,
    });
    const handleCopy = async () => {
        if (!data?.referralUrl)
            return;
        await navigator.clipboard.writeText(data.referralUrl);
        setCopied(true);
        toast.success("Link copiado!");
        setTimeout(() => setCopied(false), 2000);
    };
    const handleWhatsApp = () => {
        if (!data?.referralUrl)
            return;
        const message = encodeURIComponent(`Estou usando o YourBrand para otimizar minhas consultas com IA. Você ganha 30% de desconto no primeiro mês! ${data.referralUrl}`);
        window.open(`https://wa.me/?text=${message}`, "_blank");
    };
    const { stats, referrals = [] } = data ?? {};
    return (<Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Gift className="h-5 w-5 text-primary"/>
            Indique & Ganhe
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          
          <div className="rounded-lg bg-muted/50 p-4 space-y-1 text-sm">
            <p className="font-medium">Como funciona:</p>
            <p className="text-muted-foreground">• Você ganha <strong>1 mês grátis</strong> quando um colega assinar</p>
            <p className="text-muted-foreground">• Seu colega ganha <strong>30% off</strong> no primeiro mês</p>
          </div>

          
          {isLoading ? (<div className="h-10 rounded-md bg-muted animate-pulse"/>) : (<div className="flex gap-2">
              <div className="flex-1 rounded-md border bg-muted/30 px-3 py-2 text-sm text-muted-foreground truncate">
                {data?.referralUrl ?? "Gerando link..."}
              </div>
              <Button size="sm" variant="outline" onClick={handleCopy} className="shrink-0" disabled={!data?.referralUrl}>
                {copied ? <Check className="h-4 w-4"/> : <Copy className="h-4 w-4"/>}
              </Button>
            </div>)}

          
          <Button className="w-full gap-2 bg-[#25D366] hover:bg-[#20b558] text-white" onClick={handleWhatsApp} disabled={!data?.referralUrl}>
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
              <path d="M12 0C5.373 0 0 5.373 0 12c0 2.099.548 4.07 1.504 5.786L.057 23.93l6.322-1.427A11.945 11.945 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.818 9.818 0 01-5.002-1.371l-.359-.213-3.729.841.857-3.633-.234-.373A9.818 9.818 0 1121.818 12 9.83 9.83 0 0112 21.818z"/>
            </svg>
            Compartilhar no WhatsApp
          </Button>

          
          {stats && (<div className="flex gap-4 text-center">
              <div className="flex-1 rounded-lg border p-3">
                <p className="text-2xl font-bold">{stats.totalInvited}</p>
                <p className="text-xs text-muted-foreground">Médicos convidados</p>
              </div>
              <div className="flex-1 rounded-lg border p-3">
                <p className="text-2xl font-bold text-primary">{stats.monthsEarned}</p>
                <p className="text-xs text-muted-foreground">Meses grátis</p>
              </div>
            </div>)}

          
          {referrals.length > 0 && (<div>
              <Button variant="ghost" className="w-full justify-between h-9 px-2 text-sm" onClick={() => setShowList(!showList)}>
                <span>Ver convites ({referrals.length})</span>
                {showList ? <ChevronUp className="h-4 w-4"/> : <ChevronDown className="h-4 w-4"/>}
              </Button>

              {showList && (<div className="mt-2 space-y-2 max-h-48 overflow-y-auto">
                  {referrals.map((r) => (<div key={r.id} className="flex items-center justify-between px-2 py-1.5 rounded-md hover:bg-muted/50">
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{r.name}</p>
                        <p className="text-xs text-muted-foreground truncate">{r.email}</p>
                      </div>
                      <StatusBadge status={r.status}/>
                    </div>))}
                </div>)}
            </div>)}
        </div>
      </DialogContent>
    </Dialog>);
}
