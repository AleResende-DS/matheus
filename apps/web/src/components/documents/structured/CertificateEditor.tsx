"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import extenso from "extenso";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { CertificateData } from "@yourbrand/shared";
interface Props {
    data: CertificateData;
    onSave: (data: CertificateData) => void;
    patientName?: string;
    consultationDate?: string;
}
function formatDateBR(isoDate?: string): string {
    if (!isoDate)
        return "";
    try {
        return new Date(isoDate).toLocaleDateString("pt-BR", {
            day: "numeric", month: "long", year: "numeric",
        });
    }
    catch {
        return "";
    }
}
function todayBR(): string {
    return new Date().toLocaleDateString("pt-BR", {
        day: "numeric", month: "long", year: "numeric",
        timeZone: "America/Sao_Paulo",
    });
}
function numberToExtenso(n: number): string {
    if (n <= 0)
        return "";
    try {
        return extenso(n);
    }
    catch {
        return String(n);
    }
}
function maskCpf(raw: string): string {
    const digits = raw.replace(/\D/g, "").slice(0, 11);
    if (digits.length <= 3)
        return digits;
    if (digits.length <= 6)
        return `${digits.slice(0, 3)}.${digits.slice(3)}`;
    if (digits.length <= 9)
        return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}
const DEFAULT_SEGMENTS = [
    "Atesto para os devidos fins que o(a) paciente ",
    ", CPF ",
    ", esteve sob meus cuidados médicos na data de ",
    ", necessitando de afastamento de suas atividades pelo período de ",
    " dia(s).",
];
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
function SlotInput({ value, placeholder, onChange, onBlur, className = "", inputMode, }: {
    value: string;
    placeholder: string;
    onChange: (v: string) => void;
    onBlur?: () => void;
    className?: string;
    inputMode?: "numeric" | "text";
}) {
    return (<input inputMode={inputMode} value={value} onChange={(e) => onChange(e.target.value)} onBlur={onBlur} placeholder={placeholder} className={`inline-block border-0 border-b-2 border-muted-foreground/30 bg-transparent font-bold text-foreground outline-none text-center transition-colors focus:border-primary ${className}`} style={{ width: `${Math.max(value.length, placeholder.length) + 2}ch` }}/>);
}
export function CertificateEditor({ data, onSave, patientName, consultationDate }: Props) {
    const resolvedDate = formatDateBR(consultationDate) || todayBR();
    const [segments, setSegments] = useState<string[]>(() => data.textSegments ?? [...DEFAULT_SEGMENTS]);
    const [name, setName] = useState(data.patientName ?? patientName ?? "");
    const [cpf, setCpf] = useState(data.patientCpf ?? "");
    const [date, setDate] = useState(data.consultationDate ?? resolvedDate);
    const [days, setDays] = useState(String(data.days).padStart(2, "0"));
    const [icdCode, setIcdCode] = useState(data.icdCode ?? "");
    const [icdDescription, setIcdDescription] = useState(data.icdDescription ?? "");
    const [includeIcd, setIncludeIcd] = useState(data.includeIcd);
    const prevPatientName = useRef(patientName);
    useEffect(() => {
        if (patientName && patientName !== prevPatientName.current && !name) {
            setName(patientName);
            prevPatientName.current = patientName;
        }
    }, [patientName, name]);
    const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const lastSavedRef = useRef<string>(JSON.stringify(data));
    const triggerSave = useCallback((s: string[], n: string, c: string, dt: string, d: string, code: string, desc: string, include: boolean) => {
        if (saveTimeoutRef.current)
            clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = setTimeout(() => {
            const dNum = Number(d) || 1;
            const extenso = numberToExtenso(dNum);
            const extensoPart = extenso ? ` (${extenso})` : "";
            const daysPadded = String(dNum).padStart(2, "0");
            const templateText = `${s[0]}${n || "________________"}${s[1]}${c || "___.___.___-__"}${s[2]}${dt}${s[3]}${daysPadded}${extensoPart}${s[4]}`;
            const next: CertificateData = {
                days: dNum,
                icdCode: code || undefined,
                icdDescription: desc || undefined,
                includeIcd: include,
                templateText,
                patientName: n || undefined,
                patientCpf: c || undefined,
                consultationDate: dt || undefined,
                textSegments: s,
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
        segments: string[];
        name: string;
        cpf: string;
        date: string;
        days: string;
        icdCode: string;
        icdDescription: string;
        includeIcd: boolean;
    }> = {}) => {
        triggerSave(overrides.segments ?? segments, overrides.name ?? name, overrides.cpf ?? cpf, overrides.date ?? date, overrides.days ?? days, overrides.icdCode ?? icdCode, overrides.icdDescription ?? icdDescription, overrides.includeIcd ?? includeIcd);
    };
    const updateSegment = (index: number, value: string) => {
        const next = segments.map((s, i) => (i === index ? value : s));
        setSegments(next);
        save({ segments: next });
    };
    const daysNum = Number(days) || 0;
    const extenso = numberToExtenso(daysNum);
    return (<div className="flex h-full min-h-0 w-full flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto px-1 py-2">
        
        <div className="rounded-lg border bg-card p-8 text-base leading-[2.2]">
          <p className="text-justify">
            <EditableText initialValue={segments[0]} onChange={(v) => updateSegment(0, v)}/>
            <SlotInput value={name} placeholder="________________" onChange={(v) => { setName(v); save({ name: v }); }}/>
            <EditableText initialValue={segments[1]} onChange={(v) => updateSegment(1, v)}/>
            <SlotInput value={cpf} placeholder="___.___.___-__" onChange={(v) => { const masked = maskCpf(v); setCpf(masked); save({ cpf: masked }); }}/>
            <EditableText initialValue={segments[2]} onChange={(v) => updateSegment(2, v)}/>
            <SlotInput value={date} placeholder="__ de ________ de ____" onChange={(v) => { setDate(v); save({ date: v }); }} className="min-w-[20ch]"/>
            <EditableText initialValue={segments[3]} onChange={(v) => updateSegment(3, v)}/>
            <SlotInput value={days} placeholder="01" onChange={(v) => {
            const digits = v.replace(/\D/g, "");
            setDays(digits);
            save({ days: digits });
        }} onBlur={() => {
            const padded = String(Number(days) || 1).padStart(2, "0");
            setDays(padded);
            save({ days: padded });
        }} inputMode="numeric" className="w-12"/>
            {extenso && <span className="text-muted-foreground"> ({extenso})</span>}
            <EditableText initialValue={segments[4]} onChange={(v) => updateSegment(4, v)}/>
          </p>
        </div>

        
        <div className="mt-4 flex items-center gap-2">
          <Switch id="include-icd" checked={includeIcd} onCheckedChange={(checked) => { setIncludeIcd(checked); save({ includeIcd: checked }); }}/>
          <Label htmlFor="include-icd" className="text-xs text-muted-foreground">
            Incluir CID-10 no atestado
          </Label>
        </div>

        
        {includeIcd && (<div className="mt-3 rounded-lg border bg-card px-8 py-5">
            <div className="flex items-baseline gap-2 flex-wrap text-base">
              <span className="font-bold shrink-0">CID-10:</span>
              <Input value={icdCode} onChange={(e) => { setIcdCode(e.target.value); save({ icdCode: e.target.value }); }} placeholder="Código" className="h-8 w-24 font-medium"/>
              <span className="text-muted-foreground">—</span>
              <Input value={icdDescription} onChange={(e) => { setIcdDescription(e.target.value); save({ icdDescription: e.target.value }); }} placeholder="Descrição do CID" className="h-8 flex-1"/>
            </div>
          </div>)}
      </div>
    </div>);
}
