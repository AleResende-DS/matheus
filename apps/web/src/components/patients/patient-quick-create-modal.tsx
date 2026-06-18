'use client';
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Loader2, Plus, X } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { DatePicker } from '@/components/ui/date-picker';
import { AddressFields } from './address-fields';
import { MedicalDataFields } from './medical-data-fields';
import type { PatientMedicalData } from '@yourbrand/shared';
interface PatientQuickCreateModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onCreated: (patientId: string) => void;
}
type ExtraField = 'address' | 'email' | 'medicalData';
const formatCpf = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 11);
    if (digits.length <= 3)
        return digits;
    if (digits.length <= 6)
        return `${digits.slice(0, 3)}.${digits.slice(3)}`;
    if (digits.length <= 9)
        return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
};
const formatPhone = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 11);
    if (digits.length <= 2)
        return digits.length ? `(${digits}` : '';
    if (digits.length <= 7)
        return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
};
export function PatientQuickCreateModal({ open, onOpenChange, onCreated }: PatientQuickCreateModalProps) {
    const [name, setName] = useState('');
    const [cpf, setCpf] = useState('');
    const [birthDate, setBirthDate] = useState('');
    const [phone, setPhone] = useState('');
    const [address, setAddress] = useState({
        zipCode: '', street: '', number: '', complement: '',
        neighborhood: '', city: '', state: '',
    });
    const [email, setEmail] = useState('');
    const [medicalData, setMedicalData] = useState<PatientMedicalData>({});
    const [activeExtras, setActiveExtras] = useState<Set<ExtraField>>(new Set());
    const [isLoading, setIsLoading] = useState(false);
    const toggleExtra = (field: ExtraField) => {
        setActiveExtras((prev) => {
            const next = new Set(prev);
            if (next.has(field))
                next.delete(field);
            else
                next.add(field);
            return next;
        });
    };
    const reset = () => {
        setName('');
        setCpf('');
        setBirthDate('');
        setPhone('');
        setAddress({ zipCode: '', street: '', number: '', complement: '', neighborhood: '', city: '', state: '' });
        setEmail('');
        setMedicalData({});
        setActiveExtras(new Set());
    };
    const handleSubmit = async () => {
        if (!name.trim()) {
            toast.error('Nome é obrigatório.');
            return;
        }
        setIsLoading(true);
        try {
            const data: Record<string, any> = { name: name.trim() };
            if (cpf)
                data.cpf = cpf;
            if (birthDate)
                data.birthDate = birthDate;
            if (phone)
                data.phone = phone;
            if (activeExtras.has('address') && address.zipCode)
                Object.assign(data, address);
            if (activeExtras.has('email') && email)
                data.email = email;
            if (activeExtras.has('medicalData') && Object.keys(medicalData).length > 0) {
                data.medicalData = medicalData;
            }
            const patient = await api.createPatient(data);
            toast.success('Paciente cadastrado.');
            reset();
            onCreated(patient.id);
        }
        catch (error: any) {
            toast.error(error?.message || 'Erro ao cadastrar paciente.');
        }
        finally {
            setIsLoading(false);
        }
    };
    const handleOpenChange = (val: boolean) => {
        if (!val)
            reset();
        onOpenChange(val);
    };
    const availableExtras: {
        key: ExtraField;
        label: string;
    }[] = [
        { key: 'email', label: 'Email' },
        { key: 'address', label: 'Endereço' },
        { key: 'medicalData', label: 'Dados médicos' },
    ];
    const inactiveExtras = availableExtras.filter(({ key }) => !activeExtras.has(key));
    return (<Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg gap-0">
        <DialogHeader className="pb-4">
          <DialogTitle>Cadastro rápido</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          
          <div>
            <Label className="text-xs">Nome *</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome completo" className="h-9"/>
          </div>

          
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs">CPF</Label>
              <Input value={cpf} onChange={(e) => setCpf(formatCpf(e.target.value))} placeholder="000.000.000-00" maxLength={14} className="h-9"/>
            </div>
            <div>
              <Label className="text-xs">Nascimento</Label>
              <DatePicker value={birthDate} onChange={setBirthDate} placeholder="dd/mm/aaaa"/>
            </div>
          </div>

          
          <div>
            <Label className="text-xs">Celular</Label>
            <Input value={phone} onChange={(e) => setPhone(formatPhone(e.target.value))} placeholder="(00) 00000-0000" maxLength={15} className="h-9"/>
          </div>

          
          {activeExtras.has('email') && (<>
              <Separator />
              <div>
                <div className="flex items-center justify-between mb-1">
                  <Label className="text-xs">Email</Label>
                  <button type="button" onClick={() => toggleExtra('email')} className="text-muted-foreground hover:text-destructive transition-colors">
                    <X className="h-3.5 w-3.5"/>
                  </button>
                </div>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@exemplo.com" className="h-9"/>
              </div>
            </>)}

          {activeExtras.has('address') && (<>
              <Separator />
              <div>
                <div className="flex items-center justify-between mb-1">
                  <Label className="text-xs font-medium">Endereço</Label>
                  <button type="button" onClick={() => toggleExtra('address')} className="text-muted-foreground hover:text-destructive transition-colors">
                    <X className="h-3.5 w-3.5"/>
                  </button>
                </div>
                <AddressFields value={address} onChange={setAddress}/>
              </div>
            </>)}

          {activeExtras.has('medicalData') && (<>
              <Separator />
              <div>
                <div className="flex items-center justify-between mb-1">
                  <Label className="text-xs font-medium">Dados médicos</Label>
                  <button type="button" onClick={() => toggleExtra('medicalData')} className="text-muted-foreground hover:text-destructive transition-colors">
                    <X className="h-3.5 w-3.5"/>
                  </button>
                </div>
                <MedicalDataFields value={medicalData} onChange={setMedicalData}/>
              </div>
            </>)}

          
          {inactiveExtras.length > 0 && (<div className="flex flex-wrap gap-1.5 pt-1">
              {inactiveExtras.map(({ key, label }) => (<Button key={key} variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => toggleExtra(key)}>
                  <Plus className="h-3 w-3"/>
                  {label}
                </Button>))}
            </div>)}
        </div>

        <DialogFooter className="pt-4">
          <Button variant="outline" size="sm" onClick={() => handleOpenChange(false)}>
            Cancelar
          </Button>
          <Button size="sm" onClick={handleSubmit} disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
            Cadastrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>);
}
