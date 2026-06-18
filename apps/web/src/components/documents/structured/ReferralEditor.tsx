"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, Plus, Trash2 } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger, } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ReferralData, ReferralItem } from "@yourbrand/shared";
interface Props {
    data: ReferralData;
    onSave: (data: ReferralData) => void;
}
function autoResize(el: HTMLTextAreaElement) {
    el.style.height = "auto";
    el.style.height = el.scrollHeight + "px";
}
const emptyReferral = (): ReferralItem => ({
    destinationSpecialty: "",
    diagnosticHypothesis: "",
    clinicalSummary: "",
    referralReason: "",
});
export function ReferralEditor({ data, onSave }: Props) {
    const [referrals, setReferrals] = useState<ReferralItem[]>(data.referrals);
    const [expandedSet, setExpandedSet] = useState<Set<number>>(() => new Set(data.referrals.map((_, i) => i)));
    const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const lastSavedRef = useRef<string>(JSON.stringify(data));
    const triggerSave = useCallback((nextReferrals: ReferralItem[]) => {
        if (saveTimeoutRef.current)
            clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = setTimeout(() => {
            const next: ReferralData = { referrals: nextReferrals };
            const serialized = JSON.stringify(next);
            if (serialized !== lastSavedRef.current) {
                lastSavedRef.current = serialized;
                onSave(next);
            }
        }, 700);
    }, [onSave]);
    useEffect(() => {
        return () => {
            if (saveTimeoutRef.current)
                clearTimeout(saveTimeoutRef.current);
        };
    }, []);
    const toggleExpand = (index: number) => {
        setExpandedSet((prev) => {
            const next = new Set(prev);
            if (next.has(index))
                next.delete(index);
            else
                next.add(index);
            return next;
        });
    };
    const updateReferral = (index: number, field: keyof ReferralItem, value: string) => {
        setReferrals((prev) => {
            const next = prev.map((r, i) => (i === index ? { ...r, [field]: value || undefined } : r));
            triggerSave(next);
            return next;
        });
    };
    const removeReferral = (index: number) => {
        setReferrals((prev) => {
            const next = prev.filter((_, i) => i !== index);
            triggerSave(next);
            return next;
        });
        setExpandedSet((prev) => {
            const next = new Set<number>();
            prev.forEach((i) => {
                if (i < index)
                    next.add(i);
                else if (i > index)
                    next.add(i - 1);
            });
            return next;
        });
    };
    const addReferral = () => {
        setReferrals((prev) => {
            const next = [...prev, emptyReferral()];
            triggerSave(next);
            return next;
        });
        setExpandedSet((prev) => new Set([...prev, referrals.length]));
    };
    return (<div className="flex h-full min-h-0 w-full flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto px-1 py-2">
        <div className="space-y-2">
          {referrals.map((ref, index) => {
            const isExpanded = expandedSet.has(index);
            return (<div key={index} className="group relative rounded-lg border bg-card p-4 transition-colors hover:border-primary/30">
                
                <div className="flex items-center justify-between">
                  <button onClick={() => toggleExpand(index)} className="flex items-center gap-1.5 text-sm font-semibold text-foreground hover:text-primary">
                    <ChevronDown className={`h-4 w-4 transition-transform ${!isExpanded ? "-rotate-90" : ""}`}/>
                    <span>{index + 1}. {ref.destinationSpecialty || "Nova especialidade"}</span>
                  </button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <button className="rounded-md p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100">
                        <Trash2 className="h-4 w-4"/>
                      </button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Excluir encaminhamento</AlertDialogTitle>
                        <AlertDialogDescription>
                          Deseja excluir o encaminhamento para {ref.destinationSpecialty ? `"${ref.destinationSpecialty}"` : "esta especialidade"}?
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={() => removeReferral(index)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                          Excluir
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>

                {isExpanded && (<div className="mt-3 space-y-3">
                    <div>
                      <Label className="text-xs text-muted-foreground">Especialidade de destino</Label>
                      <Input value={ref.destinationSpecialty} onChange={(e) => updateReferral(index, "destinationSpecialty", e.target.value)} placeholder="Ex: Endocrinologia" className="h-8"/>
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Hipótese diagnóstica</Label>
                      <Input value={ref.diagnosticHypothesis} onChange={(e) => updateReferral(index, "diagnosticHypothesis", e.target.value)} placeholder="Hipótese diagnóstica" className="h-8"/>
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Resumo clínico</Label>
                      <textarea value={ref.clinicalSummary} onChange={(e) => {
                        updateReferral(index, "clinicalSummary", e.target.value);
                        autoResize(e.target);
                    }} ref={(el) => { if (el)
                    autoResize(el); }} placeholder="Resumo clínico relevante para a especialidade (2-4 frases)" className="mt-1 w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring/30" rows={2} style={{ overflow: "hidden" }}/>
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Motivo do encaminhamento</Label>
                      <textarea value={ref.referralReason} onChange={(e) => {
                        updateReferral(index, "referralReason", e.target.value);
                        autoResize(e.target);
                    }} ref={(el) => { if (el)
                    autoResize(el); }} placeholder="Motivo do encaminhamento" className="mt-1 w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring/30" rows={1} style={{ overflow: "hidden" }}/>
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Pergunta ao especialista (opcional)</Label>
                      <Input value={ref.questionToSpecialist ?? ""} onChange={(e) => updateReferral(index, "questionToSpecialist", e.target.value)} placeholder="Pergunta ao especialista" className="h-8"/>
                    </div>
                  </div>)}
              </div>);
        })}
        </div>

        <Button variant="outline" size="sm" onClick={addReferral} className="mt-4 gap-2 border-dashed">
          <Plus className="h-4 w-4"/>
          Adicionar encaminhamento
        </Button>
      </div>
    </div>);
}
