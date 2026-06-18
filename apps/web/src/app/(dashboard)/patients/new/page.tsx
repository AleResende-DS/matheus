'use client';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageContentCardBody, PageContentCardHeader, } from '@/components/layout/PageContentCard';
import { PatientForm } from '@/components/patients/patient-form';
export default function NewPatientPage() {
    const router = useRouter();
    return (<>
      <PageContentCardHeader>
        <div className="flex items-center gap-3 min-w-0">
          <Button variant="ghost" size="icon" onClick={() => router.push('/patients')} className="shrink-0" aria-label="Voltar">
            <ArrowLeft className="h-4 w-4"/>
          </Button>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold leading-tight">Novo Paciente</h1>
            <p className="truncate text-sm text-muted-foreground">Preencha os dados do paciente</p>
          </div>
        </div>
      </PageContentCardHeader>

      <PageContentCardBody>
        <div className="h-full overflow-y-auto">
          <div className="mx-auto w-full max-w-[780px] px-4 py-6">
            <PatientForm />
          </div>
        </div>
      </PageContentCardBody>
    </>);
}
