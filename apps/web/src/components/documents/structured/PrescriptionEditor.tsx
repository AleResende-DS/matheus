"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronRight, Plus, Trash2, X } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger, } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, } from "@/components/ui/tooltip";
import type { PrescriptionData, PrescriptionMedication, MedicationRoute, MedicationClassification, } from "@yourbrand/shared";
const ROUTE_OPTIONS: {
    value: MedicationRoute;
    label: string;
}[] = [
    { value: "oral", label: "Oral" },
    { value: "topical", label: "Tópico" },
    { value: "injectable", label: "Injetável" },
    { value: "inhaled", label: "Inalatório" },
    { value: "nasal", label: "Nasal" },
    { value: "ophthalmic", label: "Oftálmico" },
    { value: "otic", label: "Otológico" },
    { value: "rectal", label: "Retal" },
    { value: "vaginal", label: "Vaginal" },
    { value: "sublingual", label: "Sublingual" },
    { value: "transdermal", label: "Transdérmico" },
    { value: "subcutaneous", label: "Subcutâneo" },
    { value: "intramuscular", label: "Intramuscular" },
    { value: "intravenous", label: "Endovenoso" },
];
const CLASSIFICATION_OPTIONS: {
    value: MedicationClassification;
    label: string;
}[] = [
    { value: "common", label: "Comum" },
    { value: "retention", label: "C1 - Retenção" },
    { value: "blue", label: "B1 - Azul" },
    { value: "yellow", label: "A - Amarela" },
];
const FORM_OPTIONS = [
    "Comprimido", "Cápsula", "Drágea", "Comprimido revestido",
    "Solução oral", "Suspensão oral", "Xarope", "Gotas",
    "Pomada", "Creme", "Gel", "Loção",
    "Solução injetável", "Pó para solução injetável",
    "Aerossol", "Spray nasal", "Solução nasal",
    "Colírio", "Supositório", "Óvulo vaginal",
    "Adesivo transdérmico", "Pó para inalação",
];
const UNIT_OPTIONS = [
    "caixa", "frasco", "tubo", "ampola", "envelope",
    "cartela", "blíster", "sachê", "unidade", "bisnaga",
];
function getRouteLabel(route: MedicationRoute): string {
    return ROUTE_OPTIONS.find((r) => r.value === route)?.label ?? route;
}
function getClassificationLabel(c: MedicationClassification): string {
    return CLASSIFICATION_OPTIONS.find((o) => o.value === c)?.label ?? c;
}
interface Props {
    data: PrescriptionData;
    onSave: (data: PrescriptionData) => void;
}
const emptyMedication = (): PrescriptionMedication => ({
    pharmacologicalName: "",
    dose: "",
    dosage: "",
    route: "oral",
    quantity: 1,
    quantityUnit: "caixa",
    classification: "common",
});
export function PrescriptionEditor({ data, onSave }: Props) {
    const [medications, setMedications] = useState<PrescriptionMedication[]>(data.medications);
    const [generalObservations, setGeneralObservations] = useState(data.generalObservations ?? "");
    const [expandedSet, setExpandedSet] = useState<Set<number>>(new Set());
    const [allExpanded, setAllExpanded] = useState(false);
    const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const lastSavedRef = useRef<string>(JSON.stringify(data));
    const triggerSave = useCallback((meds: PrescriptionMedication[], obs: string) => {
        if (saveTimeoutRef.current)
            clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = setTimeout(() => {
            const next: PrescriptionData = {
                medications: meds,
                generalObservations: obs || undefined,
            };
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
    const toggleAllExpanded = (checked: boolean) => {
        setAllExpanded(checked);
        if (checked) {
            setExpandedSet(new Set(medications.map((_, i) => i)));
        }
        else {
            setExpandedSet(new Set());
        }
    };
    const updateMed = (index: number, field: keyof PrescriptionMedication, value: unknown) => {
        setMedications((prev) => {
            const next = prev.map((m, i) => (i === index ? { ...m, [field]: value } : m));
            triggerSave(next, generalObservations);
            return next;
        });
    };
    const removeMed = (index: number) => {
        setMedications((prev) => {
            const next = prev.filter((_, i) => i !== index);
            triggerSave(next, generalObservations);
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
    const addMed = () => {
        setMedications((prev) => {
            const next = [...prev, emptyMedication()];
            triggerSave(next, generalObservations);
            return next;
        });
        setExpandedSet((prev) => new Set([...prev, medications.length]));
    };
    const handleObsChange = (value: string) => {
        setGeneralObservations(value);
        triggerSave(medications, value);
    };
    const hasBlue = medications.some((m) => m.classification === "blue");
    const hasYellow = medications.some((m) => m.classification === "yellow");
    return (<div className="flex h-full min-h-0 w-full flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto px-1 py-2">
        
        <div className="mb-4 flex items-center justify-between">
          <div className="flex flex-wrap gap-2">
            {hasBlue && (<Badge variant="outline" className="border-blue-300 bg-blue-50 text-blue-700">
                Contém medicamento B1 (receita azul)
              </Badge>)}
            {hasYellow && (<Badge variant="outline" className="border-yellow-300 bg-yellow-50 text-yellow-700">
                Contém medicamento Lista A (receita amarela)
              </Badge>)}
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="expand-toggle" className="text-xs text-muted-foreground">
              Expandir todos
            </Label>
            <Switch id="expand-toggle" checked={allExpanded} onCheckedChange={toggleAllExpanded}/>
          </div>
        </div>

        
        <div className="space-y-2">
          {medications.map((med, index) => {
            const isExpanded = expandedSet.has(index);
            return isExpanded ? (<ExpandedMedCard key={index} index={index} med={med} onUpdate={updateMed} onRemove={removeMed} onCollapse={() => toggleExpand(index)}/>) : (<SummaryMedLine key={index} index={index} med={med} onRemove={removeMed} onClick={() => toggleExpand(index)}/>);
        })}
        </div>

        <Button variant="outline" size="sm" onClick={addMed} className="mt-4 gap-2 border-dashed">
          <Plus className="h-4 w-4"/>
          Adicionar medicamento
        </Button>

        
        <div className="mt-6 border-t pt-4">
          <Label className="text-sm font-medium">Observações gerais</Label>
          <Textarea value={generalObservations} onChange={(e) => handleObsChange(e.target.value)} placeholder="Observações gerais da prescrição" className="mt-1 min-h-[60px]"/>
        </div>
      </div>
    </div>);
}
function SummaryMedLine({ index, med, onRemove, onClick, }: {
    index: number;
    med: PrescriptionMedication;
    onRemove: (i: number) => void;
    onClick: () => void;
}) {
    const parts = [
        med.dose,
        med.pharmaceuticalForm,
        med.dosage,
        getRouteLabel(med.route),
        med.duration,
    ].filter(Boolean);
    return (<div className="group flex items-start gap-2 rounded-md px-2 py-1.5 transition-colors hover:bg-muted/50 cursor-pointer" onClick={onClick}>
      <span className="mt-0.5 w-6 shrink-0 text-right text-sm text-muted-foreground">
        {index + 1}.
      </span>
      <div className="flex-1 min-w-0">
        <span className="text-sm">
          <strong>{med.pharmacologicalName || "Sem nome"}{med.commercialName ? ` (${med.commercialName})` : ""}</strong>
          {parts.length > 0 && (<span className="text-muted-foreground"> — {parts.join(" — ")}</span>)}
          {med.classification !== "common" && (<Badge variant="outline" className="ml-2 text-[10px] px-1.5 py-0">
              {getClassificationLabel(med.classification)}
            </Badge>)}
        </span>
        {med.observations && (<p className="text-xs text-muted-foreground mt-0.5">{med.observations}</p>)}
      </div>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <button onClick={(e) => e.stopPropagation()} className="mt-0.5 rounded-md p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100">
            <Trash2 className="h-3.5 w-3.5"/>
          </button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir medicamento</AlertDialogTitle>
            <AlertDialogDescription>
              Deseja excluir {med.pharmacologicalName ? `"${med.pharmacologicalName}"` : "este medicamento"} da prescrição?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => onRemove(index)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>);
}
function ExpandedMedCard({ index, med, onUpdate, onRemove, onCollapse, }: {
    index: number;
    med: PrescriptionMedication;
    onUpdate: (i: number, field: keyof PrescriptionMedication, value: unknown) => void;
    onRemove: (i: number) => void;
    onCollapse: () => void;
}) {
    const hasOptionalFields = med.classification !== "common" || !!med.observations;
    const [showOptional, setShowOptional] = useState(hasOptionalFields);
    const [editingCommercial, setEditingCommercial] = useState(false);
    const commercialInputRef = useRef<HTMLInputElement>(null);
    return (<div className="group relative rounded-lg border bg-card p-4 transition-colors hover:border-primary/30">
      
      <div className="mb-3 flex items-center justify-between">
        <button onClick={onCollapse} className="flex items-center gap-1.5 text-sm font-semibold text-foreground hover:text-primary">
          <ChevronDown className="h-4 w-4"/>
          <span>{index + 1}. {med.pharmacologicalName || "Novo medicamento"}{med.commercialName ? ` (${med.commercialName})` : ""}</span>
        </button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <button className="rounded-md p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100">
              <Trash2 className="h-4 w-4"/>
            </button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Excluir medicamento</AlertDialogTitle>
              <AlertDialogDescription>
                Deseja excluir {med.pharmacologicalName ? `"${med.pharmacologicalName}"` : "este medicamento"} da prescrição?
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={() => onRemove(index)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                Excluir
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      
      <div className="grid grid-cols-12 gap-2">
        <div className="col-span-5">
          <Label className="text-xs text-muted-foreground">Nome farmacológico</Label>
          <div className="relative flex items-center">
            <Input value={med.pharmacologicalName} onChange={(e) => onUpdate(index, "pharmacologicalName", e.target.value)} placeholder="Ex: Amoxicilina" className="h-8 pr-8"/>
            {med.commercialName ? (<span className="absolute right-1.5 flex items-center gap-0.5 rounded bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">
                ({med.commercialName})
                <button type="button" onClick={() => onUpdate(index, "commercialName", undefined)} className="ml-0.5 rounded-sm hover:bg-destructive/10 hover:text-destructive">
                  <X className="h-3 w-3"/>
                </button>
              </span>) : (<TooltipProvider delayDuration={300}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button type="button" onClick={() => {
                setEditingCommercial(true);
                setTimeout(() => commercialInputRef.current?.focus(), 0);
            }} className="absolute right-1.5 rounded-sm p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground">
                      <Plus className="h-3.5 w-3.5"/>
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="top">
                    <p className="text-xs">Adicionar nome comercial</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>)}
          </div>
          {editingCommercial && !med.commercialName && (<Input ref={commercialInputRef} onBlur={(e) => {
                const val = e.target.value.trim();
                if (val)
                    onUpdate(index, "commercialName", val);
                setEditingCommercial(false);
            }} onKeyDown={(e) => {
                if (e.key === "Enter") {
                    e.preventDefault();
                    (e.target as HTMLInputElement).blur();
                }
                else if (e.key === "Escape") {
                    setEditingCommercial(false);
                }
            }} placeholder="Nome comercial" className="mt-1 h-7 text-xs"/>)}
        </div>
        <div className="col-span-1">
          <Label className="text-xs text-muted-foreground">Dose</Label>
          <Input value={med.dose} onChange={(e) => onUpdate(index, "dose", e.target.value)} placeholder="500mg" className="h-8"/>
        </div>
        <div className="col-span-3">
          <Label className="text-xs text-muted-foreground">Forma farmacêutica</Label>
          <Combobox options={FORM_OPTIONS} value={med.pharmaceuticalForm ?? ""} onChange={(v) => onUpdate(index, "pharmaceuticalForm", v || undefined)} placeholder="Selecionar..." searchPlaceholder="Buscar forma..." className="h-8 text-sm"/>
        </div>
        <div className="col-span-3">
          <Label className="text-xs text-muted-foreground">Quantidade</Label>
          <div className="flex h-8">
            <Input type="number" min={1} value={med.quantity} onChange={(e) => onUpdate(index, "quantity", Number(e.target.value) || 1)} className="h-8 rounded-r-none border-r-0 w-14 text-center"/>
            <Combobox options={UNIT_OPTIONS} value={med.quantityUnit} onChange={(v) => onUpdate(index, "quantityUnit", v)} placeholder="un." searchPlaceholder="Buscar..." className="h-8 rounded-l-none text-sm flex-1"/>
          </div>
        </div>
      </div>

      
      <div className="mt-2 grid grid-cols-12 gap-2">
        <div className="col-span-7">
          <Label className="text-xs text-muted-foreground">Posologia</Label>
          <Input value={med.dosage} onChange={(e) => onUpdate(index, "dosage", e.target.value)} placeholder="Ex: 1 comprimido de 8 em 8 horas" className="h-8"/>
        </div>
        <div className="col-span-3">
          <Label className="text-xs text-muted-foreground">Duração</Label>
          <Input value={med.duration ?? ""} onChange={(e) => onUpdate(index, "duration", e.target.value || undefined)} placeholder="Ex: 7 dias" className="h-8"/>
        </div>
        <div className="col-span-2">
          <Label className="text-xs text-muted-foreground">Via</Label>
          <Combobox options={ROUTE_OPTIONS.map((r) => r.label)} value={getRouteLabel(med.route)} onChange={(v) => {
            const match = ROUTE_OPTIONS.find((r) => r.label === v);
            if (match)
                onUpdate(index, "route", match.value);
        }} placeholder="Via" searchPlaceholder="Buscar via..." className="h-8 text-sm"/>
        </div>
      </div>

      
      <button onClick={() => setShowOptional(!showOptional)} className="mt-2 flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
        {showOptional ? <ChevronDown className="h-3 w-3"/> : <ChevronRight className="h-3 w-3"/>}
        Classificação e observações
      </button>

      {showOptional && (<div className="mt-2 grid grid-cols-12 gap-2">
          <div className="col-span-4">
            <Label className="text-xs text-muted-foreground">Classificação</Label>
            <Select value={med.classification} onValueChange={(v) => onUpdate(index, "classification", v)}>
              <SelectTrigger className="h-8">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CLASSIFICATION_OPTIONS.map((c) => (<SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>))}
              </SelectContent>
            </Select>
          </div>
          <div className="col-span-8">
            <Label className="text-xs text-muted-foreground">Observações</Label>
            <Input value={med.observations ?? ""} onChange={(e) => onUpdate(index, "observations", e.target.value || undefined)} placeholder="Observações opcionais" className="h-8"/>
          </div>
        </div>)}
    </div>);
}
