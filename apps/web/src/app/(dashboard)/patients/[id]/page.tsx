'use client';
import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Brain, Calendar, FileText, Heart, Mail, MapPin, Pencil, Phone, RefreshCw, Stethoscope, Trash2, User, } from 'lucide-react';
import { toast } from 'sonner';
import ReactMarkdown from 'react-markdown';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageContentCardBody, PageContentCardHeader, } from '@/components/layout/PageContentCard';
import type { PatientMedicalData } from '@yourbrand/shared';
interface PatientConsultation {
    id: string;
    title: string | null;
    createdAt: string;
    completedAt: string | null;
    _count: {
        documents: number;
    };
}
interface PatientData {
    id: string;
    name: string;
    cpf: string | null;
    birthDate: string | null;
    email: string | null;
    phone: string | null;
    zipCode: string | null;
    street: string | null;
    number: string | null;
    complement: string | null;
    neighborhood: string | null;
    city: string | null;
    state: string | null;
    medicalData: PatientMedicalData | null;
    aiSummary: string | null;
    aiSummaryUpdatedAt: string | null;
    consultations: PatientConsultation[];
}
const formatCpf = (cpf: string | null) => {
    if (!cpf)
        return null;
    const d = cpf.replace(/\D/g, '');
    if (d.length !== 11)
        return cpf;
    return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
};
const formatPhone = (phone: string | null) => {
    if (!phone)
        return null;
    const d = phone.replace(/\D/g, '');
    if (d.length === 11)
        return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
    return phone;
};
const genderLabels: Record<string, string> = {
    male: 'Masculino',
    female: 'Feminino',
    intersex: 'Intersexo',
};
export default function PatientDetailPage() {
    const id = useParams<{
        id: string;
    }>()?.id as string;
    const router = useRouter();
    const [patient, setPatient] = useState<PatientData | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isRegenerating, setIsRegenerating] = useState(false);
    useEffect(() => {
        const load = async () => {
            try {
                const data = await api.getPatient(id);
                setPatient(data);
            }
            catch (error: any) {
                toast.error(error?.message || 'Erro ao carregar paciente.');
                router.push('/patients');
            }
            finally {
                setIsLoading(false);
            }
        };
        load();
    }, [id, router]);
    const handleRegenerate = async () => {
        if (!patient)
            return;
        const lastUpdate = patient.aiSummaryUpdatedAt ? new Date(patient.aiSummaryUpdatedAt).getTime() : 0;
        const hasNewCompletedConsultation = patient.consultations.some((c) => c.completedAt && new Date(c.completedAt).getTime() > lastUpdate);
        if (patient.aiSummary && !hasNewCompletedConsultation) {
            toast.info('O resumo já está atualizado. Nenhuma consulta nova concluída desde a última atualização.');
            return;
        }
        setIsRegenerating(true);
        try {
            await api.regeneratePatientSummary(id);
            const data = await api.getPatient(id);
            setPatient(data);
            toast.success('Resumo atualizado.');
        }
        catch (error: any) {
            toast.error(error?.message || 'Erro ao gerar resumo.');
        }
        finally {
            setIsRegenerating(false);
        }
    };
    const handleDelete = async () => {
        if (!confirm('Tem certeza que deseja excluir este paciente?'))
            return;
        try {
            await api.deletePatient(id);
            toast.success('Paciente excluído.');
            router.push('/patients');
        }
        catch (error: any) {
            toast.error(error?.message || 'Erro ao excluir paciente.');
        }
    };
    if (isLoading || !patient) {
        return (<>
        <PageContentCardHeader>
          <div className="animate-pulse flex items-center gap-3">
            <div className="h-8 w-8 rounded bg-muted"/>
            <div>
              <div className="h-5 w-48 rounded bg-muted"/>
              <div className="mt-1 h-4 w-32 rounded bg-muted"/>
            </div>
          </div>
        </PageContentCardHeader>
        <PageContentCardBody>
          <div className="mx-auto w-full max-w-[780px] animate-pulse space-y-4 px-4 py-6">
            <div className="h-40 rounded-lg bg-muted"/>
            <div className="grid grid-cols-2 gap-4">
              <div className="h-24 rounded-lg bg-muted"/>
              <div className="h-24 rounded-lg bg-muted"/>
            </div>
            <div className="h-32 rounded-lg bg-muted"/>
          </div>
        </PageContentCardBody>
      </>);
    }
    const age = patient.birthDate
        ? Math.floor((Date.now() - new Date(patient.birthDate).getTime()) / (365.25 * 24 * 60 * 60 * 1000))
        : null;
    const medicalData = patient.medicalData || {};
    const hasMedicalData = Object.keys(medicalData).length > 0;
    const tagSections: {
        label: string;
        values: string[];
    }[] = [
        { label: 'Alergias', values: medicalData.allergies || [] },
        { label: 'Medicamentos', values: medicalData.activeMedications || [] },
        { label: 'Diagnósticos', values: medicalData.activeDiagnoses || [] },
        { label: 'Hist. pessoal', values: medicalData.personalHistory || [] },
        { label: 'Hist. familiar', values: medicalData.familyHistory || [] },
        { label: 'Hist. cirúrgico', values: medicalData.surgicalHistory || [] },
    ].filter((s) => s.values.length > 0);
    const hasContactInfo = patient.email || patient.phone || patient.street;
    return (<>
      
      <PageContentCardHeader>
        <div className="flex items-center gap-3 min-w-0">
          <Button variant="ghost" size="icon" onClick={() => router.push('/patients')} className="shrink-0" aria-label="Voltar">
            <ArrowLeft className="h-4 w-4"/>
          </Button>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold leading-tight">{patient.name}</h1>
            <p className="truncate text-sm text-muted-foreground">
              {[age ? `${age} anos` : null, formatCpf(patient.cpf)].filter(Boolean).join(' · ')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={() => router.push(`/patients/${id}/edit`)}>
            <Pencil className="mr-2 h-4 w-4"/>
            Editar
          </Button>
          <Button variant="outline" size="icon" onClick={handleDelete} aria-label="Excluir paciente">
            <Trash2 className="h-4 w-4 text-destructive"/>
          </Button>
        </div>
      </PageContentCardHeader>

      
      <PageContentCardBody>
        <div className="h-full overflow-y-auto">
          <div className="mx-auto w-full max-w-[780px] space-y-4 px-4 py-6">

            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 pt-4 px-4">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10">
                    <Brain className="h-3.5 w-3.5 text-primary"/>
                  </div>
                  <CardTitle className="text-sm font-medium">Resumo clínico</CardTitle>
                </div>
                <Button variant="ghost" size="sm" onClick={handleRegenerate} disabled={isRegenerating} className="h-7 text-xs">
                  <RefreshCw className={`mr-1 h-3 w-3 ${isRegenerating ? 'animate-spin' : ''}`}/>
                  Atualizar
                </Button>
              </CardHeader>
              <CardContent className="px-4 pb-4">
                {patient.aiSummary ? (<div className="prose prose-sm dark:prose-invert max-w-none text-sm">
                    <ReactMarkdown>{patient.aiSummary}</ReactMarkdown>
                  </div>) : (<p className="text-sm text-muted-foreground">
                    Nenhum resumo disponível. Será gerado após a primeira consulta concluída.
                  </p>)}
                {patient.aiSummaryUpdatedAt && (<p className="mt-3 text-xs text-muted-foreground">
                    Atualizado em {new Date(patient.aiSummaryUpdatedAt).toLocaleDateString('pt-BR')}
                  </p>)}
              </CardContent>
            </Card>

            
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              
              {hasContactInfo && (<Card>
                  <CardHeader className="flex flex-row items-center gap-2 space-y-0 pb-2 pt-4 px-4">
                    <div className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-500/10">
                      <User className="h-3.5 w-3.5 text-blue-500"/>
                    </div>
                    <CardTitle className="text-sm font-medium">Dados cadastrais</CardTitle>
                  </CardHeader>
                  <CardContent className="px-4 pb-4 space-y-2.5">
                    {patient.email && (<div className="flex items-center gap-2.5 text-sm">
                        <Mail className="h-3.5 w-3.5 text-muted-foreground shrink-0"/>
                        <span className="truncate">{patient.email}</span>
                      </div>)}
                    {patient.phone && (<div className="flex items-center gap-2.5 text-sm">
                        <Phone className="h-3.5 w-3.5 text-muted-foreground shrink-0"/>
                        <span>{formatPhone(patient.phone)}</span>
                      </div>)}
                    {patient.birthDate && (<div className="flex items-center gap-2.5 text-sm">
                        <Calendar className="h-3.5 w-3.5 text-muted-foreground shrink-0"/>
                        <span>{new Date(patient.birthDate).toLocaleDateString('pt-BR')}</span>
                      </div>)}
                    {patient.street && (<div className="flex items-start gap-2.5 text-sm">
                        <MapPin className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-0.5"/>
                        <span>
                          {[patient.street, patient.number, patient.complement].filter(Boolean).join(', ')}
                          {patient.neighborhood && ` - ${patient.neighborhood}`}
                          {patient.city && `, ${patient.city}`}
                          {patient.state && `/${patient.state}`}
                          {patient.zipCode && ` - ${patient.zipCode}`}
                        </span>
                      </div>)}
                  </CardContent>
                </Card>)}

              
              {hasMedicalData && (<Card>
                  <CardHeader className="flex flex-row items-center gap-2 space-y-0 pb-2 pt-4 px-4">
                    <div className="flex h-7 w-7 items-center justify-center rounded-md bg-rose-500/10">
                      <Heart className="h-3.5 w-3.5 text-rose-500"/>
                    </div>
                    <CardTitle className="text-sm font-medium">Dados médicos</CardTitle>
                  </CardHeader>
                  <CardContent className="px-4 pb-4 space-y-3">
                    {(medicalData.biologicalGender || medicalData.bloodType) && (<div className="flex flex-wrap gap-2">
                        {medicalData.biologicalGender && (<Badge variant="secondary" className="text-xs">
                            {genderLabels[medicalData.biologicalGender] || medicalData.biologicalGender}
                          </Badge>)}
                        {medicalData.bloodType && (<Badge variant="secondary" className="text-xs">
                            Tipo {medicalData.bloodType}
                          </Badge>)}
                      </div>)}

                    {tagSections.map(({ label, values }) => (<div key={label}>
                        <p className="text-xs font-medium text-muted-foreground mb-1">{label}</p>
                        <div className="flex flex-wrap gap-1">
                          {values.map((v) => (<Badge key={v} variant="outline" className="text-xs font-normal">
                              {v}
                            </Badge>))}
                        </div>
                      </div>))}

                    {medicalData.observations && (<div>
                        <p className="text-xs font-medium text-muted-foreground mb-1">Observações</p>
                        <p className="text-sm text-foreground/80">{medicalData.observations}</p>
                      </div>)}
                  </CardContent>
                </Card>)}
            </div>

            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 pt-4 px-4">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-500/10">
                    <Stethoscope className="h-3.5 w-3.5 text-emerald-500"/>
                  </div>
                  <CardTitle className="text-sm font-medium">Consultas</CardTitle>
                  {patient.consultations.length > 0 && (<Badge variant="secondary" className="text-xs">
                      {patient.consultations.length}
                    </Badge>)}
                </div>
              </CardHeader>
              <CardContent className="px-4 pb-4">
                {patient.consultations.length === 0 ? (<div className="flex flex-col items-center justify-center py-6 text-center">
                    <Stethoscope className="mb-2 h-8 w-8 text-muted-foreground/40"/>
                    <p className="text-sm text-muted-foreground">Nenhuma consulta vinculada.</p>
                  </div>) : (<div className="space-y-1.5">
                    {patient.consultations.map((c) => (<div key={c.id} onClick={() => router.push(`/consultations/${c.id}`)} className="group flex cursor-pointer items-center justify-between rounded-md border px-3 py-2.5 transition-all hover:bg-muted/40 hover:shadow-sm">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-muted/60 shrink-0">
                            <FileText className="h-3.5 w-3.5 text-muted-foreground"/>
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">{c.title || 'Sem título'}</p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(c.createdAt).toLocaleDateString('pt-BR')}
                              {c.completedAt && (<span className="ml-1.5 text-emerald-600 dark:text-emerald-400">· Concluída</span>)}
                            </p>
                          </div>
                        </div>
                        <Badge variant="outline" className="text-xs shrink-0">
                          {c._count.documents} doc(s)
                        </Badge>
                      </div>))}
                  </div>)}
              </CardContent>
            </Card>

          </div>
        </div>
      </PageContentCardBody>
    </>);
}
