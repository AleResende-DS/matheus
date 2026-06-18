"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, CircleHelp, FileText, Loader2, MapPin, Printer, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, } from "@/components/ui/tooltip";
import { DatePicker } from "@/components/ui/date-picker";
import type { BatchDocument } from "@yourbrand/shared";
import type { PatientInfo } from "@/lib/documents/generateStructuredPdf";
import { getPrintSummary } from "@/lib/documents/generateStructuredPdf";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import { toast } from "sonner";
const BR_STATES = [
    "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS",
    "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC",
    "SP", "SE", "TO",
];
interface PrePrintModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    documents: BatchDocument[];
    onConfirm: (patient: PatientInfo) => void;
    patient?: {
        id: string;
        name: string;
        cpf?: string | null;
        birthDate?: string | null;
        street?: string | null;
        number?: string | null;
        neighborhood?: string | null;
        city?: string | null;
        state?: string | null;
        zipCode?: string | null;
        medicalData?: any;
    } | null;
    consultationId?: string;
}
function analyzeDocuments(documents: BatchDocument[]) {
    const types = new Set<string>();
    let hasControlledPrescription = false;
    let extractedName = "";
    let extractedCpf = "";
    for (const doc of documents) {
        const type = doc.structuredData?.type ?? doc.type ?? "";
        if (type)
            types.add(type);
        if (type === "PRESCRIPTION" && doc.structuredData?.type === "PRESCRIPTION") {
            const meds = doc.structuredData.data.medications;
            for (const med of meds) {
                if (med.classification === "retention" ||
                    med.classification === "blue" ||
                    med.classification === "yellow") {
                    hasControlledPrescription = true;
                    break;
                }
            }
        }
        if (doc.structuredData?.type === "CERTIFICATE") {
            const cert = doc.structuredData.data;
            if (cert.patientName && !extractedName)
                extractedName = cert.patientName;
            if (cert.patientCpf && !extractedCpf)
                extractedCpf = cert.patientCpf;
        }
    }
    const onlyDeclaracao = types.size === 1 && types.has("ATTENDANCE_DECLARATION");
    const onlyCommonPrescription = types.size === 1 && types.has("PRESCRIPTION") && !hasControlledPrescription;
    return {
        showCpf: !onlyDeclaracao && !onlyCommonPrescription,
        showAddress: hasControlledPrescription,
        showAgeSex: hasControlledPrescription,
        extractedName,
        extractedCpf,
    };
}
function maskCpf(value: string): string {
    const digits = value.replace(/\D/g, "").slice(0, 11);
    if (digits.length <= 3)
        return digits;
    if (digits.length <= 6)
        return `${digits.slice(0, 3)}.${digits.slice(3)}`;
    if (digits.length <= 9)
        return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}
function FilledBadge({ filled }: {
    filled: boolean;
}) {
    if (!filled)
        return null;
    return (<div className="flex items-center justify-center h-5 w-5 rounded-full bg-emerald-100 dark:bg-emerald-900/40 shrink-0">
      <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400"/>
    </div>);
}
function calculateAge(birthDateIso: string): number {
    const birth = new Date(birthDateIso + "T12:00:00");
    const today = new Date();
    let years = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate()))
        years--;
    return years;
}
function formatBirthDateDisplay(birthDateIso: string): string {
    const birth = new Date(birthDateIso + "T12:00:00");
    const dd = String(birth.getUTCDate()).padStart(2, "0");
    const mm = String(birth.getUTCMonth() + 1).padStart(2, "0");
    const yyyy = birth.getUTCFullYear();
    return `${dd}/${mm}/${yyyy}`;
}
function maskCep(value: string): string {
    const digits = value.replace(/\D/g, "").slice(0, 8);
    if (digits.length <= 5)
        return digits;
    return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}
export function PrePrintModal({ open, onOpenChange, documents, onConfirm, patient, consultationId, }: PrePrintModalProps) {
    const queryClient = useQueryClient();
    const [name, setName] = useState("");
    const [cpf, setCpf] = useState("");
    const [street, setStreet] = useState("");
    const [houseNumber, setHouseNumber] = useState("");
    const [neighborhood, setNeighborhood] = useState("");
    const [city, setCity] = useState("");
    const [state, setState] = useState("");
    const [birthDateIso, setBirthDateIso] = useState("");
    const [sex, setSex] = useState("");
    const [showCepModal, setShowCepModal] = useState(false);
    const [cepValue, setCepValue] = useState("");
    const [isFetchingCep, setIsFetchingCep] = useState(false);
    const [searchResults, setSearchResults] = useState<any[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [showNameDropdown, setShowNameDropdown] = useState(false);
    const [showCpfDropdown, setShowCpfDropdown] = useState(false);
    const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
    const [isLinking, setIsLinking] = useState(false);
    const searchTimeoutRef = useRef<ReturnType<typeof setTimeout>>();
    const nameInputRef = useRef<HTMLInputElement>(null);
    const cpfInputRef = useRef<HTMLInputElement>(null);
    const lastSavedPatientRef = useRef<PrePrintModalProps["patient"]>(null);
    const { showCpf, showAddress, showAgeSex, extractedName, extractedCpf } = useMemo(() => analyzeDocuments(documents), [documents]);
    const searchPatients = useCallback(async (query: string) => {
        if (query.length < 2) {
            setSearchResults([]);
            return;
        }
        setIsSearching(true);
        try {
            const results = await api.searchPatients(query.replace(/\D/g, '').length >= 3 ? query.replace(/\D/g, '') : query);
            setSearchResults(results.slice(0, 5));
        }
        catch {
            setSearchResults([]);
        }
        finally {
            setIsSearching(false);
        }
    }, []);
    const handleSearchDebounced = useCallback((query: string) => {
        if (searchTimeoutRef.current)
            clearTimeout(searchTimeoutRef.current);
        searchTimeoutRef.current = setTimeout(() => searchPatients(query), 300);
    }, [searchPatients]);
    const handleSelectPatient = useCallback((result: any) => {
        setName(result.name || "");
        setCpf(result.cpf ? maskCpf(result.cpf) : "");
        setStreet(result.street || "");
        setHouseNumber(result.number || "");
        setNeighborhood(result.neighborhood || "");
        setCity(result.city || "");
        setState(result.state || "");
        if (result.birthDate) {
            const birth = new Date(result.birthDate);
            const iso = birth.toISOString().split("T")[0];
            setBirthDateIso(iso);
        }
        else {
            setBirthDateIso("");
        }
        const gender = result.medicalData?.biologicalGender;
        if (gender === "male")
            setSex("Masculino");
        else if (gender === "female")
            setSex("Feminino");
        setSelectedPatientId(result.id);
        setShowNameDropdown(false);
        setShowCpfDropdown(false);
        setSearchResults([]);
    }, []);
    useEffect(() => {
        return () => {
            if (searchTimeoutRef.current)
                clearTimeout(searchTimeoutRef.current);
        };
    }, []);
    useEffect(() => {
        if (!open)
            return;
        setSearchResults([]);
        setSelectedPatientId(null);
        setShowNameDropdown(false);
        setShowCpfDropdown(false);
        setShowCepModal(false);
        setCepValue("");
        const src = lastSavedPatientRef.current ?? patient;
        if (src) {
            setName(src.name || "");
            setCpf(src.cpf ? maskCpf(src.cpf) : "");
            setStreet(src.street || "");
            setHouseNumber(src.number || "");
            setNeighborhood(src.neighborhood || "");
            setCity(src.city || "");
            setState(src.state || "");
            if (src.birthDate) {
                const birth = new Date(src.birthDate);
                const iso = birth.toISOString().split("T")[0];
                setBirthDateIso(iso);
            }
            else {
                setBirthDateIso("");
            }
            const gender = src.medicalData?.biologicalGender;
            if (gender === "male")
                setSex("Masculino");
            else if (gender === "female")
                setSex("Feminino");
            else
                setSex("");
        }
        else {
            setName(extractedName);
            setCpf(extractedCpf ? maskCpf(extractedCpf) : "");
            setStreet("");
            setHouseNumber("");
            setNeighborhood("");
            setCity("");
            setState("");
            setBirthDateIso("");
            setSex("");
        }
    }, [open, patient, extractedName, extractedCpf]);
    const age = useMemo(() => {
        if (!birthDateIso)
            return undefined;
        return calculateAge(birthDateIso);
    }, [birthDateIso]);
    const addressString = useMemo(() => {
        const parts = [street, houseNumber, neighborhood].filter(Boolean);
        return parts.join(", ");
    }, [street, houseNumber, neighborhood]);
    const patientInfo: PatientInfo = useMemo(() => ({
        name,
        cpf: showCpf ? cpf || undefined : undefined,
        address: showAddress ? addressString || undefined : undefined,
        city: showAddress ? city || undefined : undefined,
        state: showAddress ? state || undefined : undefined,
        age: showAgeSex && age !== undefined ? age : undefined,
        birthDate: birthDateIso ? formatBirthDateDisplay(birthDateIso) : undefined,
        sex: showAgeSex ? sex || undefined : undefined,
    }), [name, cpf, addressString, city, state, age, birthDateIso, sex, showCpf, showAddress, showAgeSex]);
    const summary = useMemo(() => getPrintSummary(documents, patientInfo), [documents, patientInfo]);
    const isValid = useMemo(() => {
        if (!name.trim())
            return false;
        if (showCpf && !cpf.trim())
            return false;
        if (showAddress) {
            if (!street.trim() || !city.trim() || !state.trim())
                return false;
        }
        if (showAgeSex) {
            if (!birthDateIso || !sex.trim())
                return false;
        }
        return true;
    }, [name, cpf, street, city, state, birthDateIso, sex, showCpf, showAddress, showAgeSex]);
    const handleCepFetch = async () => {
        const clean = cepValue.replace(/\D/g, "");
        if (clean.length !== 8) {
            toast.error("CEP deve ter 8 dígitos.");
            return;
        }
        setIsFetchingCep(true);
        try {
            const res = await fetch(`https://viacep.com.br/ws/${clean}/json/`);
            const data = await res.json();
            if (data.erro) {
                toast.error("CEP não encontrado.");
                return;
            }
            setStreet(data.logradouro || "");
            setNeighborhood(data.bairro || "");
            setCity(data.localidade || "");
            setState(data.uf || "");
            setShowCepModal(false);
            setCepValue("");
        }
        catch {
            toast.error("Erro ao buscar CEP.");
        }
        finally {
            setIsFetchingCep(false);
        }
    };
    const handleConfirm = async () => {
        if (!isValid || isLinking)
            return;
        setIsLinking(true);
        try {
            if (selectedPatientId && consultationId) {
                await api.updateConsultationPatient(consultationId, selectedPatientId);
                await saveFieldsToPatient(selectedPatientId);
            }
            else if (patient) {
                await saveFieldsToPatient(patient.id);
            }
            else if (consultationId && name.trim()) {
                const rawCpf = cpf.replace(/\D/g, "");
                const newPatient = await api.createPatient({
                    name: name.trim(),
                    ...(rawCpf.length === 11 ? { cpf: rawCpf } : {}),
                    ...(street ? { street } : {}),
                    ...(houseNumber ? { number: houseNumber } : {}),
                    ...(neighborhood ? { neighborhood } : {}),
                    ...(city ? { city } : {}),
                    ...(state ? { state } : {}),
                    ...(birthDateIso ? { birthDate: birthDateIso } : {}),
                    ...(sex ? { medicalData: { biologicalGender: sex === "Masculino" ? "male" : "female" } } : {}),
                });
                await api.updateConsultationPatient(consultationId, newPatient.id);
            }
            const rawCpfSnap = cpf.replace(/\D/g, "");
            lastSavedPatientRef.current = {
                id: selectedPatientId || patient?.id || "",
                name,
                cpf: rawCpfSnap.length === 11 ? rawCpfSnap : patient?.cpf ?? null,
                street: street || null,
                number: houseNumber || null,
                neighborhood: neighborhood || null,
                city: city || null,
                state: state || null,
                birthDate: birthDateIso || null,
                medicalData: sex
                    ? { biologicalGender: sex === "Masculino" ? "male" : "female" }
                    : patient?.medicalData ?? null,
            };
            queryClient.invalidateQueries({ queryKey: queryKeys.consultations.all });
            queryClient.invalidateQueries({ queryKey: queryKeys.patients.all });
        }
        catch {
            console.error("Failed to save/link patient");
        }
        setIsLinking(false);
        onConfirm(patientInfo);
    };
    const saveFieldsToPatient = async (patientId: string) => {
        const rawCpf = cpf.replace(/\D/g, "");
        const updates: Record<string, any> = {};
        if (rawCpf.length === 11)
            updates.cpf = rawCpf;
        if (street)
            updates.street = street;
        if (houseNumber)
            updates.number = houseNumber;
        if (neighborhood)
            updates.neighborhood = neighborhood;
        if (city)
            updates.city = city;
        if (state)
            updates.state = state;
        if (birthDateIso)
            updates.birthDate = birthDateIso;
        if (sex) {
            const gender = sex === "Masculino" ? "male" : sex === "Feminino" ? "female" : undefined;
            if (gender)
                updates.medicalData = { biologicalGender: gender };
        }
        if (Object.keys(updates).length > 0) {
            try {
                await api.updatePatient(patientId, updates);
            }
            catch {
                console.error("Failed to update patient fields");
            }
        }
    };
    return (<Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md flex flex-col p-0 gap-0 overflow-hidden [&>button:last-child]:hidden">
        
        <DialogHeader className="px-6 pt-6 pb-4 border-b bg-gradient-to-b from-background to-muted/20 flex-shrink-0">
          <DialogTitle className="flex items-center gap-3 text-xl">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-teal-600 shadow-lg shadow-teal-500/20">
              <Printer className="h-5 w-5 text-white"/>
            </div>
            <span className="flex-1">Dados do Paciente</span>
            {summary.pageCount > 0 && (<TooltipProvider delayDuration={300}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span role="img" tabIndex={-1} className="text-muted-foreground hover:text-foreground transition-colors cursor-help">
                      <CircleHelp className="h-5 w-5"/>
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="max-w-xs space-y-1 p-3">
                    <p className="text-xs font-medium flex items-center gap-1.5">
                      <FileText className="h-3 w-3"/>
                      Resumo de impressão
                    </p>
                    <ul className="space-y-0.5">
                      {summary.labels.map((label, idx) => (<li key={idx} className="text-xs flex items-center gap-1.5">
                          <span className="h-1 w-1 rounded-full bg-teal-500 shrink-0"/>
                          {label}
                        </li>))}
                    </ul>
                    <p className="text-[10px] text-muted-foreground pt-1 border-t">
                      Total: {summary.pageCount} página{summary.pageCount !== 1 ? "s" : ""}
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>)}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Preencha os dados necessários para gerar o PDF
          </DialogDescription>
        </DialogHeader>

        
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          
          <div className="space-y-1.5 relative">
            <Label htmlFor="patient-name">
              Nome completo <span className="text-destructive">*</span>
            </Label>
            <div className="relative flex items-center gap-2">
              <div className="relative flex-1">
                <Input ref={nameInputRef} id="patient-name" value={name} onChange={(e) => {
            setName(e.target.value);
            setSelectedPatientId(null);
            if (!patient) {
                handleSearchDebounced(e.target.value);
                setShowNameDropdown(true);
                setShowCpfDropdown(false);
            }
        }} onFocus={() => {
            if (!patient && searchResults.length > 0)
                setShowNameDropdown(true);
        }} onBlur={() => {
            setTimeout(() => setShowNameDropdown(false), 200);
        }} placeholder="Nome do paciente" autoComplete="off"/>
                {isSearching && !patient && (<Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground"/>)}
              </div>
              <FilledBadge filled={!!name.trim()}/>
            </div>
            {showNameDropdown && searchResults.length > 0 && !patient && (<div className="absolute z-50 top-full left-0 right-0 mt-1 rounded-md border bg-popover shadow-md">
                {searchResults.map((r) => (<button key={r.id} type="button" className="flex w-full items-center justify-between px-3 py-2 text-sm hover:bg-accent text-left" onMouseDown={(e) => e.preventDefault()} onClick={() => handleSelectPatient(r)}>
                    <span className="font-medium">{r.name}</span>
                    {r.cpf && <span className="text-muted-foreground text-xs">{maskCpf(r.cpf)}</span>}
                  </button>))}
              </div>)}
          </div>

          
          {showCpf && (<div className="space-y-1.5 relative">
              <Label htmlFor="patient-cpf">
                CPF <span className="text-destructive">*</span>
              </Label>
              <div className="relative flex items-center gap-2">
                <div className="relative flex-1">
                  <Input ref={cpfInputRef} id="patient-cpf" value={cpf} onChange={(e) => {
                const masked = maskCpf(e.target.value);
                setCpf(masked);
                setSelectedPatientId(null);
                if (!patient) {
                    const digits = masked.replace(/\D/g, "");
                    if (digits.length >= 3) {
                        handleSearchDebounced(digits);
                        setShowCpfDropdown(true);
                        setShowNameDropdown(false);
                    }
                }
            }} onFocus={() => {
                if (!patient && searchResults.length > 0)
                    setShowCpfDropdown(true);
            }} onBlur={() => {
                setTimeout(() => setShowCpfDropdown(false), 200);
            }} placeholder="000.000.000-00" autoComplete="off" inputMode="numeric"/>
                  {isSearching && !patient && (<Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground"/>)}
                </div>
                <FilledBadge filled={cpf.replace(/\D/g, "").length === 11}/>
              </div>
              {showCpfDropdown && searchResults.length > 0 && !patient && (<div className="absolute z-50 top-full left-0 right-0 mt-1 rounded-md border bg-popover shadow-md">
                  {searchResults.map((r) => (<button key={r.id} type="button" className="flex w-full items-center justify-between px-3 py-2 text-sm hover:bg-accent text-left" onMouseDown={(e) => e.preventDefault()} onClick={() => handleSelectPatient(r)}>
                      <span className="font-medium">{r.name}</span>
                      {r.cpf && <span className="text-muted-foreground text-xs">{maskCpf(r.cpf)}</span>}
                    </button>))}
                </div>)}
            </div>)}

          
          {showAddress && (<div className="space-y-3 rounded-lg border-2 border-blue-200 bg-blue-50/50 dark:border-blue-900/60 dark:bg-blue-950/20 p-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-blue-700 dark:text-blue-400 uppercase tracking-wide">
                  Endereço — exigido para receituário
                </p>
                <Button type="button" variant="outline" size="sm" className="h-7 text-xs gap-1.5 border-blue-300 text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:text-blue-400 dark:hover:bg-blue-950" onClick={() => setShowCepModal(true)}>
                  <Search className="h-3 w-3"/>
                  Buscar CEP
                </Button>
              </div>

              
              {showCepModal && (<div className="rounded-md border border-blue-300 bg-white dark:bg-background p-3 space-y-2">
                  <Label className="text-xs">Digite o CEP</Label>
                  <div className="flex items-center gap-2">
                    <Input value={cepValue} onChange={(e) => setCepValue(maskCep(e.target.value))} placeholder="00000-000" maxLength={9} inputMode="numeric" className="h-8 text-sm" onKeyDown={(e) => {
                    if (e.key === "Enter")
                        handleCepFetch();
                }} autoFocus/>
                    <Button type="button" size="sm" className="h-8 text-xs gap-1" onClick={handleCepFetch} disabled={isFetchingCep}>
                      {isFetchingCep ? (<Loader2 className="h-3 w-3 animate-spin"/>) : (<MapPin className="h-3 w-3"/>)}
                      Buscar
                    </Button>
                    <Button type="button" variant="ghost" size="sm" className="h-8 text-xs" onClick={() => { setShowCepModal(false); setCepValue(""); }}>
                      Fechar
                    </Button>
                  </div>
                </div>)}

              <div className="space-y-1.5">
                <Label htmlFor="patient-street">
                  Rua / logradouro <span className="text-destructive">*</span>
                </Label>
                <div className="flex items-center gap-2">
                  <Input id="patient-street" value={street} onChange={(e) => setStreet(e.target.value)} placeholder="Rua, Av..." autoComplete="off" className="flex-1"/>
                  <FilledBadge filled={!!street.trim()}/>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="patient-number">Número</Label>
                  <div className="flex items-center gap-2">
                    <Input id="patient-number" value={houseNumber} onChange={(e) => setHouseNumber(e.target.value)} placeholder="123" autoComplete="off" className="flex-1"/>
                    <FilledBadge filled={!!houseNumber.trim()}/>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="patient-neighborhood">Bairro</Label>
                  <div className="flex items-center gap-2">
                    <Input id="patient-neighborhood" value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} placeholder="Bairro" autoComplete="off" className="flex-1"/>
                    <FilledBadge filled={!!neighborhood.trim()}/>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="patient-city">
                    Cidade <span className="text-destructive">*</span>
                  </Label>
                  <div className="flex items-center gap-2">
                    <Input id="patient-city" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Cidade" autoComplete="off" className="flex-1"/>
                    <FilledBadge filled={!!city.trim()}/>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="patient-state">
                    UF <span className="text-destructive">*</span>
                  </Label>
                  <div className="flex items-center gap-2">
                    <Select value={state} onValueChange={setState}>
                      <SelectTrigger id="patient-state" className="flex-1">
                        <SelectValue placeholder="UF"/>
                      </SelectTrigger>
                      <SelectContent>
                        {BR_STATES.map((uf) => (<SelectItem key={uf} value={uf}>
                            {uf}
                          </SelectItem>))}
                      </SelectContent>
                    </Select>
                    <FilledBadge filled={!!state}/>
                  </div>
                </div>
              </div>
            </div>)}

          
          {showAgeSex && (<div className="space-y-3 rounded-lg border-2 border-yellow-200 bg-yellow-50/50 dark:border-yellow-900/60 dark:bg-yellow-950/20 p-3">
              <p className="text-xs font-medium text-yellow-700 dark:text-yellow-500 uppercase tracking-wide">
                Dados adicionais — receituário controlado
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="patient-birthdate">
                    Data de nascimento <span className="text-destructive">*</span>
                  </Label>
                  <div className="flex items-center gap-2">
                    <DatePicker value={birthDateIso} onChange={setBirthDateIso} placeholder="dd/mm/aaaa" className="flex-1"/>
                    <FilledBadge filled={!!birthDateIso}/>
                  </div>
                  {birthDateIso && age !== undefined && (<p className="text-xs text-muted-foreground">
                      {age} anos
                    </p>)}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="patient-sex">
                    Sexo <span className="text-destructive">*</span>
                  </Label>
                  <div className="flex items-center gap-2">
                    <Select value={sex} onValueChange={setSex}>
                      <SelectTrigger id="patient-sex" className="flex-1">
                        <SelectValue placeholder="Selecionar"/>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Masculino">Masculino</SelectItem>
                        <SelectItem value="Feminino">Feminino</SelectItem>
                      </SelectContent>
                    </Select>
                    <FilledBadge filled={!!sex}/>
                  </div>
                </div>
              </div>
            </div>)}
        </div>

        
        <DialogFooter className="px-6 py-4 border-t bg-gradient-to-t from-background to-muted/20 flex-shrink-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleConfirm} disabled={!isValid || isLinking} className="gap-2 bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 shadow-lg shadow-teal-500/20">
            {isLinking ? (<Loader2 className="h-4 w-4 animate-spin"/>) : (<FileText className="h-4 w-4"/>)}
            Gerar PDF
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>);
}
