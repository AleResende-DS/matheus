"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { AttendanceDeclarationData } from "@yourbrand/shared";
interface Props {
    data: AttendanceDeclarationData;
    onSave: (data: AttendanceDeclarationData) => void;
    patientName?: string;
}
function EditableText({ initialValue, onChange, }: {
    initialValue: string;
    onChange: (v: string) => void;
}) {
    const ref = useRef<HTMLSpanElement>(null);
    const initialized = useRef(false);
    useEffect(() => {
        if (!initialized.current && ref.current) {
            ref.current.textContent = initialValue;
            initialized.current = true;
        }
    }, [initialValue]);
    return (<span ref={ref} contentEditable suppressContentEditableWarning onInput={() => {
            if (ref.current)
                onChange(ref.current.textContent ?? "");
        }} className="outline-none"/>);
}
function SlotInput({ value, placeholder, onChange, className = "", }: {
    value: string;
    placeholder: string;
    onChange: (v: string) => void;
    className?: string;
}) {
    return (<input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={`inline-block border-0 border-b-2 border-muted-foreground/30 bg-transparent font-bold text-foreground outline-none text-center transition-colors focus:border-primary ${className}`} style={{ width: `${Math.max(value.length, placeholder.length) + 2}ch` }}/>);
}
const DEFAULT_SEGMENTS = [
    "Declaro para os devidos fins que o(a) paciente ",
    " compareceu a esta consulta médica na data de ",
    ".",
];
export function AttendanceDeclarationEditor({ data, onSave, patientName }: Props) {
    const [segments, setSegments] = useState<string[]>([...DEFAULT_SEGMENTS]);
    const [name, setName] = useState(patientName ?? "");
    const [consultationDate, setConsultationDate] = useState(data.consultationDate);
    const [entryTime, setEntryTime] = useState(data.entryTime ?? "");
    const [exitTime, setExitTime] = useState(data.exitTime ?? "");
    const [includeTime, setIncludeTime] = useState(true);
    const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const lastSavedRef = useRef<string>(JSON.stringify(data));
    const triggerSave = useCallback((nextDate: string, nextEntry: string, nextExit: string) => {
        if (saveTimeoutRef.current)
            clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = setTimeout(() => {
            const next: AttendanceDeclarationData = {
                consultationDate: nextDate,
                entryTime: nextEntry || undefined,
                exitTime: nextExit || undefined,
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
    const save = (overrides: Partial<{
        consultationDate: string;
        entryTime: string;
        exitTime: string;
    }> = {}) => {
        triggerSave(overrides.consultationDate ?? consultationDate, overrides.entryTime ?? entryTime, overrides.exitTime ?? exitTime);
    };
    const updateSegment = (index: number, value: string) => {
        setSegments((prev) => prev.map((s, i) => (i === index ? value : s)));
    };
    return (<div className="flex h-full min-h-0 w-full flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto px-1 py-2">
        
        <div className="rounded-lg border bg-card p-8 text-base leading-[2.2]">
          <p className="text-justify">
            <EditableText initialValue={segments[0]} onChange={(v) => updateSegment(0, v)}/>
            <SlotInput value={name} placeholder="________________" onChange={(v) => setName(v)}/>
            <EditableText initialValue={segments[1]} onChange={(v) => updateSegment(1, v)}/>
            <SlotInput value={consultationDate} placeholder="__ de ________ de ____" onChange={(v) => { setConsultationDate(v); save({ consultationDate: v }); }} className="min-w-[20ch]"/>
            <EditableText initialValue={segments[2]} onChange={(v) => updateSegment(2, v)}/>
          </p>
        </div>

        
        <div className="mt-4 flex items-center gap-2">
          <Switch id="include-time" checked={includeTime} onCheckedChange={(checked) => setIncludeTime(checked)}/>
          <Label htmlFor="include-time" className="text-xs text-muted-foreground">
            Incluir horário de entrada e saída
          </Label>
        </div>

        
        {includeTime && (<div className="mt-3 rounded-lg border bg-card px-8 py-5">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Label className="text-xs text-muted-foreground">Entrada</Label>
                <input type="time" value={entryTime} onChange={(e) => { setEntryTime(e.target.value); save({ entryTime: e.target.value }); }} className="h-8 w-28 rounded-md border bg-transparent px-2 text-sm"/>
              </div>
              <div className="flex items-center gap-2">
                <Label className="text-xs text-muted-foreground">Saída</Label>
                <input type="time" value={exitTime} onChange={(e) => { setExitTime(e.target.value); save({ exitTime: e.target.value }); }} className="h-8 w-28 rounded-md border bg-transparent px-2 text-sm"/>
              </div>
            </div>
          </div>)}
      </div>
    </div>);
}
