"use client";
import { useEffect, useState } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
interface DoctorProfileModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onComplete: () => void;
}
function maskCep(value: string): string {
    const digits = value.replace(/\D/g, "").slice(0, 8);
    if (digits.length <= 5)
        return digits;
    return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}
function maskPhone(value: string): string {
    const digits = value.replace(/\D/g, "").slice(0, 11);
    if (digits.length <= 2)
        return digits.length ? `(${digits}` : "";
    if (digits.length <= 6)
        return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    if (digits.length <= 10)
        return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}
export function getDoctorMissingFields(user: {
    crm?: string | null;
    specialty?: string | null;
    city?: string | null;
    state?: string | null;
}): string[] {
    const missing: string[] = [];
    if (!user.crm)
        missing.push("CRM");
    if (!user.specialty)
        missing.push("Especialidade");
    if (!user.city)
        missing.push("Cidade");
    if (!user.state)
        missing.push("UF");
    return missing;
}
export function DoctorProfileModal({ open, onOpenChange, onComplete, }: DoctorProfileModalProps) {
    const { user, refreshSession } = useAuth();
    const [isSaving, setIsSaving] = useState(false);
    const [isFetchingCep, setIsFetchingCep] = useState(false);
    const [cepError, setCepError] = useState("");
    const [form, setForm] = useState({
        crm: "",
        rqe: "",
        specialty: "",
        clinicName: "",
        zipCode: "",
        address: "",
        addressNumber: "",
        neighborhood: "",
        city: "",
        state: "",
        phone: "",
    });
    useEffect(() => {
        if (!open || !user)
            return;
        setForm({
            crm: user.crm || "",
            rqe: user.rqe || "",
            specialty: user.specialty || "",
            clinicName: user.clinicName || "",
            zipCode: user.zipCode || "",
            address: user.address || "",
            addressNumber: user.addressNumber || "",
            neighborhood: user.neighborhood || "",
            city: user.city || "",
            state: user.state || "",
            phone: user.phone || "",
        });
    }, [open, user]);
    const handleCepChange = async (rawCep: string) => {
        const cep = rawCep.replace(/\D/g, "");
        setForm((prev) => ({ ...prev, zipCode: maskCep(rawCep) }));
        setCepError("");
        if (cep.length === 8) {
            setIsFetchingCep(true);
            try {
                const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
                const data = await res.json();
                if (data.erro) {
                    setCepError("CEP não encontrado");
                }
                else {
                    setForm((prev) => ({
                        ...prev,
                        address: data.logradouro || prev.address,
                        neighborhood: data.bairro || prev.neighborhood,
                        city: data.localidade || prev.city,
                        state: data.uf || prev.state,
                    }));
                }
            }
            catch {
                setCepError("Erro ao buscar CEP");
            }
            finally {
                setIsFetchingCep(false);
            }
        }
    };
    const isValid = form.crm.trim() !== "" &&
        form.specialty.trim() !== "" &&
        form.city.trim() !== "" &&
        form.state.trim() !== "";
    const handleSave = async () => {
        if (!isValid)
            return;
        setIsSaving(true);
        try {
            await api.updateProfile({
                crm: form.crm || undefined,
                rqe: form.rqe || undefined,
                specialty: form.specialty || undefined,
                clinicName: form.clinicName || undefined,
                address: form.address || undefined,
                addressNumber: form.addressNumber || undefined,
                neighborhood: form.neighborhood || undefined,
                city: form.city || undefined,
                state: form.state || undefined,
                zipCode: form.zipCode.replace(/\D/g, "") || undefined,
                phone: form.phone || undefined,
            });
            await refreshSession();
            toast.success("Dados profissionais salvos");
            onOpenChange(false);
            onComplete();
        }
        catch {
            toast.error("Erro ao salvar dados");
        }
        finally {
            setIsSaving(false);
        }
    };
    return (<Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden [&>button:last-child]:hidden">
        <DialogHeader className="px-6 pt-6 pb-4 border-b flex-shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-amber-500"/>
            Complete seus dados profissionais
          </DialogTitle>
          <DialogDescription>
            Para imprimir documentos médicos, preencha as informações obrigatórias que aparecerão no cabeçalho e rodapé.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          
          <div className="space-y-2">
            <Label>CRM *</Label>
            <Input value={form.crm} onChange={(e) => setForm((prev) => ({ ...prev, crm: e.target.value }))} placeholder="Ex: SP 123456"/>
          </div>

          
          <div className="space-y-2">
            <Label>Especialidade *</Label>
            <Input value={form.specialty} onChange={(e) => setForm((prev) => ({ ...prev, specialty: e.target.value }))} placeholder="Ex: Clínica Médica"/>
          </div>

          
          <div className="space-y-2">
            <Label>RQE (opcional)</Label>
            <Input value={form.rqe} onChange={(e) => setForm((prev) => ({ ...prev, rqe: e.target.value }))} placeholder="Registro de Qualificação de Especialista"/>
          </div>

          <Separator />

          
          <div className="space-y-2">
            <Label>Nome do consultório (opcional)</Label>
            <Input value={form.clinicName} onChange={(e) => setForm((prev) => ({ ...prev, clinicName: e.target.value }))} placeholder="Ex: Consultório Dr. João"/>
          </div>

          
          <div className="space-y-2">
            <Label>Telefone (opcional)</Label>
            <Input value={form.phone} onChange={(e) => setForm((prev) => ({ ...prev, phone: maskPhone(e.target.value) }))} placeholder="(11) 99999-8888" maxLength={15}/>
          </div>

          <Separator />

          
          <div className="space-y-2">
            <Label>CEP</Label>
            <div className="flex items-center gap-2">
              <Input value={form.zipCode} onChange={(e) => handleCepChange(e.target.value)} placeholder="00000-000" maxLength={9} className="w-36"/>
              {isFetchingCep && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground"/>}
            </div>
            {cepError && <p className="text-sm text-destructive">{cepError}</p>}
          </div>

          
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2 space-y-2">
              <Label>Endereço (opcional)</Label>
              <Input value={form.address} onChange={(e) => setForm((prev) => ({ ...prev, address: e.target.value }))} placeholder="Rua das Flores"/>
            </div>
            <div className="space-y-2">
              <Label>Número</Label>
              <Input value={form.addressNumber} onChange={(e) => setForm((prev) => ({ ...prev, addressNumber: e.target.value }))} placeholder="123"/>
            </div>
          </div>

          
          <div className="space-y-2">
            <Label>Bairro (opcional)</Label>
            <Input value={form.neighborhood} onChange={(e) => setForm((prev) => ({ ...prev, neighborhood: e.target.value }))} placeholder="Bairro"/>
          </div>

          
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2 space-y-2">
              <Label>Cidade *</Label>
              <Input value={form.city} onChange={(e) => setForm((prev) => ({ ...prev, city: e.target.value }))} placeholder="Cidade"/>
            </div>
            <div className="space-y-2">
              <Label>UF *</Label>
              <Input value={form.state} onChange={(e) => setForm((prev) => ({ ...prev, state: e.target.value.toUpperCase() }))} placeholder="UF" maxLength={2}/>
            </div>
          </div>
        </div>

        <DialogFooter className="px-6 py-4 border-t flex-shrink-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={!isValid || isSaving}>
            {isSaving && <Loader2 className="h-4 w-4 animate-spin mr-2"/>}
            Salvar e continuar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>);
}
