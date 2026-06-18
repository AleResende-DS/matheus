'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, User, MapPin, Heart } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DatePicker } from '@/components/ui/date-picker';
import { AddressFields } from './address-fields';
import { MedicalDataFields } from './medical-data-fields';
import type { PatientMedicalData, Patient } from '@yourbrand/shared';
interface PatientFormProps {
    patient?: Patient;
}
export function PatientForm({ patient }: PatientFormProps) {
    const router = useRouter();
    const isEditing = !!patient;
    const formatCpfValue = (value: string) => {
        const digits = value.replace(/\D/g, '').slice(0, 11);
        if (digits.length <= 3)
            return digits;
        if (digits.length <= 6)
            return `${digits.slice(0, 3)}.${digits.slice(3)}`;
        if (digits.length <= 9)
            return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
        return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
    };
    const formatPhoneValue = (value: string) => {
        const digits = value.replace(/\D/g, '').slice(0, 11);
        if (digits.length <= 2)
            return digits.length ? `(${digits}` : '';
        if (digits.length <= 7)
            return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
        return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
    };
    const [name, setName] = useState(patient?.name || '');
    const [cpf, setCpf] = useState(patient?.cpf ? formatCpfValue(patient.cpf) : '');
    const [birthDate, setBirthDate] = useState(patient?.birthDate ? new Date(patient.birthDate).toISOString().split('T')[0] : '');
    const [email, setEmail] = useState(patient?.email || '');
    const [phone, setPhone] = useState(patient?.phone ? formatPhoneValue(patient.phone) : '');
    const [address, setAddress] = useState({
        zipCode: patient?.zipCode || '',
        street: patient?.street || '',
        number: patient?.number || '',
        complement: patient?.complement || '',
        neighborhood: patient?.neighborhood || '',
        city: patient?.city || '',
        state: patient?.state || '',
    });
    const [medicalData, setMedicalData] = useState<PatientMedicalData>((patient?.medicalData as PatientMedicalData) || {});
    const [isLoading, setIsLoading] = useState(false);
    const handleSubmit = async () => {
        if (!name.trim()) {
            toast.error('Nome é obrigatório.');
            return;
        }
        setIsLoading(true);
        try {
            const data = {
                name: name.trim(),
                cpf: cpf || undefined,
                birthDate: birthDate || undefined,
                email: email || undefined,
                phone: phone || undefined,
                ...address,
                medicalData: Object.keys(medicalData).length > 0 ? medicalData : undefined,
            };
            if (isEditing) {
                await api.updatePatient(patient.id, data);
                toast.success('Paciente atualizado.');
                router.push(`/patients/${patient.id}`);
            }
            else {
                const created = await api.createPatient(data);
                toast.success('Paciente cadastrado.');
                router.push(`/patients/${created.id}`);
            }
        }
        catch (error: any) {
            toast.error(error?.message || 'Erro ao salvar paciente.');
        }
        finally {
            setIsLoading(false);
        }
    };
    return (<div className="space-y-4">
      
      <Card>
        <CardHeader className="flex flex-row items-center gap-2 pb-3 pt-4 px-4">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10">
            <User className="h-3.5 w-3.5 text-primary"/>
          </div>
          <CardTitle className="text-sm font-medium">Dados Pessoais</CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label>Nome *</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome completo"/>
            </div>
            <div>
              <Label>CPF</Label>
              <Input value={cpf} onChange={(e) => setCpf(formatCpfValue(e.target.value))} placeholder="000.000.000-00" maxLength={14}/>
            </div>
            <div>
              <Label>Data de nascimento</Label>
              <DatePicker value={birthDate} onChange={setBirthDate} placeholder="Selecione a data"/>
            </div>
            <div>
              <Label>Email</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@exemplo.com"/>
            </div>
            <div>
              <Label>Celular</Label>
              <Input value={phone} onChange={(e) => setPhone(formatPhoneValue(e.target.value))} placeholder="(00) 00000-0000" maxLength={15}/>
            </div>
          </div>
        </CardContent>
      </Card>

      
      <Card>
        <CardHeader className="flex flex-row items-center gap-2 pb-3 pt-4 px-4">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-500/10">
            <MapPin className="h-3.5 w-3.5 text-blue-500"/>
          </div>
          <CardTitle className="text-sm font-medium">Endereço</CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          <AddressFields value={address} onChange={setAddress}/>
        </CardContent>
      </Card>

      
      <Card>
        <CardHeader className="flex flex-row items-center gap-2 pb-3 pt-4 px-4">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-rose-500/10">
            <Heart className="h-3.5 w-3.5 text-rose-500"/>
          </div>
          <CardTitle className="text-sm font-medium">Dados Médicos</CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          <MedicalDataFields value={medicalData} onChange={setMedicalData}/>
        </CardContent>
      </Card>

      
      <div className="flex justify-end gap-3 pt-2 pb-4">
        <Button variant="outline" onClick={() => router.back()}>
          Cancelar
        </Button>
        <Button onClick={handleSubmit} disabled={isLoading}>
          {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
          {isEditing ? 'Salvar alterações' : 'Cadastrar paciente'}
        </Button>
      </div>
    </div>);
}
