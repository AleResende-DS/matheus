"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GripVertical, Plus, Trash2, } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, } from "@/components/ui/select";
import { EXAM_CATEGORIES, type ExamRequestData, type ExamItem } from "@yourbrand/shared";
interface Props {
    data: ExamRequestData;
    onSave: (data: ExamRequestData) => void;
}
type GroupedExams = {
    category: string;
    exams: {
        exam: ExamItem;
        index: number;
    }[];
}[];
function groupByCategory(exams: ExamItem[]): GroupedExams {
    const map = new Map<string, {
        exam: ExamItem;
        index: number;
    }[]>();
    exams.forEach((exam, index) => {
        const cat = exam.category || "Outros";
        if (!map.has(cat))
            map.set(cat, []);
        map.get(cat)!.push({ exam, index });
    });
    return Array.from(map.entries()).map(([category, exams]) => ({ category, exams }));
}
function autoResize(el: HTMLTextAreaElement) {
    el.style.height = "auto";
    el.style.height = el.scrollHeight + "px";
}
export function ExamRequestEditor({ data, onSave }: Props) {
    const [exams, setExams] = useState<ExamItem[]>(data.exams);
    const [diagnosticHypothesis, setDiagnosticHypothesis] = useState(data.diagnosticHypothesis ?? "");
    const [generalIndication, setGeneralIndication] = useState(data.generalClinicalIndication ?? "");
    const [dragIndex, setDragIndex] = useState<number | null>(null);
    const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
    const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const lastSavedRef = useRef<string>(JSON.stringify(data));
    const triggerSave = useCallback((nextExams: ExamItem[], hyp: string, ind: string) => {
        if (saveTimeoutRef.current)
            clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = setTimeout(() => {
            const next: ExamRequestData = {
                exams: nextExams,
                diagnosticHypothesis: hyp || undefined,
                generalClinicalIndication: ind || undefined,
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
    const updateExam = (index: number, field: keyof ExamItem, value: unknown) => {
        setExams((prev) => {
            const next = prev.map((e, i) => (i === index ? { ...e, [field]: value } : e));
            triggerSave(next, diagnosticHypothesis, generalIndication);
            return next;
        });
    };
    const removeExam = (index: number) => {
        setExams((prev) => {
            const next = prev.filter((_, i) => i !== index);
            triggerSave(next, diagnosticHypothesis, generalIndication);
            return next;
        });
    };
    const addExam = () => {
        setExams((prev) => {
            const next = [...prev, { name: "", clinicalIndication: "", suggested: false, category: "Outros" }];
            triggerSave(next, diagnosticHypothesis, generalIndication);
            return next;
        });
    };
    const grouped = useMemo(() => groupByCategory(exams), [exams]);
    const handleDragStart = (index: number) => {
        setDragIndex(index);
    };
    const handleDragOver = (e: React.DragEvent, index: number) => {
        e.preventDefault();
        setDragOverIndex(index);
    };
    const handleDrop = (targetIndex: number) => {
        if (dragIndex === null || dragIndex === targetIndex) {
            setDragIndex(null);
            setDragOverIndex(null);
            return;
        }
        setExams((prev) => {
            const next = [...prev];
            const [moved] = next.splice(dragIndex, 1);
            next.splice(targetIndex, 0, moved);
            triggerSave(next, diagnosticHypothesis, generalIndication);
            return next;
        });
        setDragIndex(null);
        setDragOverIndex(null);
    };
    const handleDragEnd = () => {
        setDragIndex(null);
        setDragOverIndex(null);
    };
    return (<div className="flex h-full min-h-0 w-full flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto px-1 py-2">
        
        <div className="mb-4 space-y-3">
          <div>
            <Label className="text-sm font-medium">Hipótese diagnóstica</Label>
            <textarea value={diagnosticHypothesis} onChange={(e) => {
            setDiagnosticHypothesis(e.target.value);
            triggerSave(exams, e.target.value, generalIndication);
            autoResize(e.target);
        }} ref={(el) => { if (el)
        autoResize(el); }} placeholder="Hipótese diagnóstica" className="mt-1 w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring/30" rows={1} style={{ overflow: "hidden" }}/>
          </div>
          <div>
            <Label className="text-sm font-medium">Indicação clínica geral</Label>
            <textarea value={generalIndication} onChange={(e) => {
            setGeneralIndication(e.target.value);
            triggerSave(exams, diagnosticHypothesis, e.target.value);
            autoResize(e.target);
        }} ref={(el) => { if (el)
        autoResize(el); }} placeholder="Indicação clínica" className="mt-1 w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring/30" rows={1} style={{ overflow: "hidden" }}/>
          </div>
        </div>

        
        <div className="mb-3">
          <span className="text-sm text-muted-foreground">
            {exams.length} exame{exams.length !== 1 ? "s" : ""}
          </span>
        </div>

        
        <div className="divide-y divide-border/40">
          {grouped.map(({ category, exams: groupExams }) => {
            const isImagem = category === "Imagem";
            return (<div key={category}>
                
                {isImagem && (<div className="py-2.5 text-center">
                    <span className="text-sm font-semibold">{category}</span>
                  </div>)}

                {groupExams.map(({ exam, index }) => {
                    const showIndication = exam.clinicalIndication &&
                        exam.clinicalIndication !== generalIndication;
                    const isDragging = dragIndex === index;
                    const isDragOver = dragOverIndex === index && dragIndex !== index;
                    return (<div key={index} draggable onDragStart={() => handleDragStart(index)} onDragOver={(e) => handleDragOver(e, index)} onDrop={() => handleDrop(index)} onDragEnd={handleDragEnd} className={`group flex items-start gap-2 px-3 py-2.5 transition-colors ${isDragging ? "opacity-40" : ""} ${isDragOver ? "bg-primary/5 ring-1 ring-inset ring-primary/20" : "hover:bg-muted/30"}`}>
                      
                      <div className="mt-1.5 cursor-grab opacity-0 group-hover:opacity-60 transition-opacity active:cursor-grabbing">
                        <GripVertical className="h-4 w-4 text-muted-foreground"/>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <Input value={exam.name} onChange={(e) => updateExam(index, "name", e.target.value)} placeholder="Nome do exame" className="h-7 border-0 bg-transparent px-0 font-medium shadow-none focus-visible:ring-0"/>
                          {exam.suggested && (<Badge variant="outline" className="shrink-0 border-orange-300 bg-orange-50 text-orange-700 text-[10px] px-1.5 py-0">
                              sugerido
                            </Badge>)}
                          
                          <Select value={exam.category || "Outros"} onValueChange={(value) => updateExam(index, "category", value)}>
                            <SelectTrigger className="h-6 w-auto shrink-0 gap-1 border-0 bg-transparent px-1 text-[11px] text-muted-foreground shadow-none opacity-0 group-hover:opacity-100 transition-opacity hover:bg-muted/60 focus:ring-0 focus:opacity-100 [&>svg]:h-3 [&>svg]:w-3">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {EXAM_CATEGORIES.map((cat) => (<SelectItem key={cat} value={cat} className="text-xs">
                                  {cat}
                                </SelectItem>))}
                            </SelectContent>
                          </Select>
                        </div>
                        {showIndication && (<Input value={exam.clinicalIndication} onChange={(e) => updateExam(index, "clinicalIndication", e.target.value)} placeholder="Indicação clínica" className="h-6 border-0 bg-transparent px-0 text-xs text-muted-foreground shadow-none focus-visible:ring-0"/>)}
                      </div>

                      
                      <button onClick={() => removeExam(index)} className="mt-1 rounded-md p-0.5 text-muted-foreground opacity-0 transition-opacity hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100">
                        <Trash2 className="h-3.5 w-3.5"/>
                      </button>
                    </div>);
                })}
              </div>);
        })}
        </div>

        <Button variant="outline" size="sm" onClick={addExam} className="mt-4 gap-2 border-dashed">
          <Plus className="h-4 w-4"/>
          Adicionar exame
        </Button>
      </div>
    </div>);
}
