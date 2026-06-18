'use client';
import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { PageContentCardBody, PageContentCardHeader, } from '@/components/layout/PageContentCard';
import { PatientForm } from '@/components/patients/patient-form';
export default function EditPatientPage() {
    const id = useParams<{
        id: string;
    }>()?.id as string;
    const router = useRouter();
    const [patient, setPatient] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);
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
    if (isLoading || !patient) {
        return (<>
        <PageContentCardHeader>
          <div className="animate-pulse">
            <div className="h-5 w-48 rounded bg-muted"/>
            <div className="mt-1 h-4 w-32 rounded bg-muted"/>
          </div>
        </PageContentCardHeader>
        <PageContentCardBody>
          <div className="mx-auto w-full max-w-[780px] animate-pulse space-y-6 px-4 py-6">
            <div className="h-32 rounded-lg bg-muted"/>
            <div className="h-32 rounded-lg bg-muted"/>
          </div>
        </PageContentCardBody>
      </>);
    }
    return (<>
      <PageContentCardHeader>
        <div className="flex items-center gap-3 min-w-0">
          <Button variant="ghost" size="icon" onClick={() => router.push(`/patients/${id}`)} className="shrink-0" aria-label="Voltar">
            <ArrowLeft className="h-4 w-4"/>
          </Button>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold leading-tight">Editar Paciente</h1>
            <p className="truncate text-sm text-muted-foreground">{patient.name}</p>
          </div>
        </div>
      </PageContentCardHeader>

      <PageContentCardBody>
        <div className="h-full overflow-y-auto">
          <div className="mx-auto w-full max-w-[780px] px-4 py-6">
            <PatientForm patient={patient}/>
          </div>
        </div>
      </PageContentCardBody>
    </>);
}
