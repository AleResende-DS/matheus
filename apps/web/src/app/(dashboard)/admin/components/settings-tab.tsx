"use client";
import { useState, useEffect } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { useAdminUnknownModels, useBackfillCosts } from "@/hooks/use-admin";
import { PricingTable } from "./pricing-table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
const EXCHANGE_RATE_KEY = "exchangeRateUsdToBrl";
export function SettingsTab() {
    const [exchangeRate, setExchangeRate] = useState(() => {
        if (typeof window === "undefined")
            return "5.50";
        return localStorage.getItem(EXCHANGE_RATE_KEY) ?? "5.50";
    });
    useEffect(() => {
        const stored = localStorage.getItem(EXCHANGE_RATE_KEY);
        if (stored)
            setExchangeRate(stored);
    }, []);
    const { data: unknownModels } = useAdminUnknownModels();
    const backfillMutation = useBackfillCosts();
    const hasUnknown = unknownModels && unknownModels.length > 0;
    const totalUnknown = unknownModels?.reduce((sum, m) => sum + m.count, 0) ?? 0;
    return (<div className="space-y-6">
      
      <div>
        <h2 className="text-base font-semibold">Settings</h2>
        <p className="text-sm text-muted-foreground mt-0.5">
          Gerencie modelos de IA, preços e recalcule custos históricos.
        </p>
      </div>

      
      {hasUnknown && (<div className="rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-700 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0"/>
            <div className="flex-1 space-y-2">
              <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
                {totalUnknown} uso{totalUnknown !== 1 ? "s" : ""} com modelo desconhecido
              </p>
              <div className="flex flex-wrap gap-2">
                {unknownModels.map((m) => (<div key={`${m.provider}/${m.model}`} className="flex items-center gap-1.5">
                    <span className="text-xs text-amber-700 dark:text-amber-400 font-mono">
                      {m.provider}/{m.model}
                    </span>
                    <Badge variant="outline" className={cn("text-[10px] border-amber-400 text-amber-700 dark:text-amber-400 dark:border-amber-600")}>
                      {m.count}
                    </Badge>
                  </div>))}
              </div>
              <p className="text-xs text-amber-600 dark:text-amber-500">
                Adicione esses modelos na tabela abaixo e clique em &ldquo;Recalcular custos&rdquo; para
                atualizar os registros históricos.
              </p>
            </div>
          </div>
        </div>)}

      
      <PricingTable />

      
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">Taxa de Câmbio</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-muted-foreground">
            Taxa USD → BRL usada para exibir custos em reais na aba AI Usage.
          </p>
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground">1 USD =</span>
            <Input type="number" step="0.01" min="0.01" value={exchangeRate} onChange={(e) => {
            const val = e.target.value;
            setExchangeRate(val);
            localStorage.setItem(EXCHANGE_RATE_KEY, val);
        }} className="w-28 h-8 text-sm"/>
            <span className="text-xs text-muted-foreground">BRL</span>
          </div>
        </CardContent>
      </Card>

      
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">Recalcular Custos</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-muted-foreground">
            Recalcula o custo de todas as execuções de IA usando os preços cadastrados acima.
            Útil após adicionar novos modelos ou atualizar preços.
          </p>
          <div className="flex items-center gap-4">
            <Button size="sm" variant="outline" disabled={backfillMutation.isPending} onClick={() => backfillMutation.mutate()}>
              <RefreshCw className={cn("h-3.5 w-3.5 mr-1.5", backfillMutation.isPending && "animate-spin")}/>
              Recalcular custos
            </Button>
            {backfillMutation.isSuccess && backfillMutation.data && (<span className="text-xs text-emerald-600 dark:text-emerald-400">
                {(backfillMutation.data as {
            updated: number;
        }).updated} registro
                {(backfillMutation.data as {
            updated: number;
        }).updated !== 1 ? "s" : ""} atualizados.
              </span>)}
          </div>
        </CardContent>
      </Card>
    </div>);
}
