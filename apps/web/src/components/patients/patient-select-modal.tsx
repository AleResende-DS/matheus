'use client';
import { useState, useEffect, useCallback } from 'react';
import { Command, CommandInput, CommandList, CommandEmpty, CommandItem } from '@/components/ui/command';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { UserPlus, FileText } from 'lucide-react';
import { api } from '@/lib/api';
import { PatientQuickCreateModal } from './patient-quick-create-modal';
import type { PatientSearchResult } from '@yourbrand/shared';
interface PatientSelectModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSelect: (patientId?: string) => void;
}
function calculateAge(birthDate: string | null): number | null {
    if (!birthDate)
        return null;
    const birth = new Date(birthDate);
    const now = new Date();
    let age = now.getFullYear() - birth.getFullYear();
    const monthDiff = now.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) {
        age--;
    }
    return age;
}
function formatCpf(cpf: string | null): string {
    if (!cpf)
        return '';
    const d = cpf.replace(/\D/g, '');
    if (d.length !== 11)
        return cpf;
    return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}
export function PatientSelectModal({ open, onOpenChange, onSelect }: PatientSelectModalProps) {
    const [search, setSearch] = useState('');
    const [results, setResults] = useState<PatientSearchResult[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [showCreate, setShowCreate] = useState(false);
    const doSearch = useCallback(async (q: string) => {
        if (!q.trim()) {
            setResults([]);
            return;
        }
        setIsLoading(true);
        try {
            const data = await api.searchPatients(q);
            setResults(data);
        }
        catch {
            setResults([]);
        }
        finally {
            setIsLoading(false);
        }
    }, []);
    useEffect(() => {
        if (!open) {
            setSearch('');
            setResults([]);
            return;
        }
        const timer = setTimeout(() => doSearch(search), 300);
        return () => clearTimeout(timer);
    }, [search, open, doSearch]);
    const handleSelect = (patientId: string) => {
        onSelect(patientId);
        onOpenChange(false);
    };
    const handleCreated = (patientId: string) => {
        setShowCreate(false);
        handleSelect(patientId);
    };
    return (<>
      <Dialog open={open && !showCreate} onOpenChange={onOpenChange}>
        <DialogContent className="p-0 sm:max-w-md">
          <DialogHeader className="px-4 pt-4">
            <DialogTitle>Selecionar paciente</DialogTitle>
          </DialogHeader>
          <Command shouldFilter={false}>
            <CommandInput placeholder="Buscar por nome ou CPF..." value={search} onValueChange={setSearch}/>
            <CommandList>
              <CommandEmpty>
                {isLoading ? 'Buscando...' : search ? 'Nenhum paciente encontrado.' : 'Digite para buscar.'}
              </CommandEmpty>
              {results.map((patient) => {
            const age = calculateAge(patient.birthDate);
            return (<CommandItem key={patient.id} onSelect={() => handleSelect(patient.id)} className="flex flex-col items-start gap-0 px-4 py-3">
                    <span className="font-medium">
                      {patient.name}
                      {age !== null && (<span className="ml-1 text-muted-foreground">({age} anos)</span>)}
                    </span>
                    {patient.cpf && (<span className="text-sm text-muted-foreground">{formatCpf(patient.cpf)}</span>)}
                  </CommandItem>);
        })}
            </CommandList>
            <div className="border-t p-2 flex flex-col gap-2">
              <Button variant="outline" className="w-full" onClick={() => {
            onSelect(undefined);
            onOpenChange(false);
        }}>
                <FileText className="mr-2 h-4 w-4"/>
                Criar sem paciente
              </Button>
              <Button variant="outline" className="w-full" onClick={() => setShowCreate(true)}>
                <UserPlus className="mr-2 h-4 w-4"/>
                Cadastrar Paciente
              </Button>
            </div>
          </Command>
        </DialogContent>
      </Dialog>

      <PatientQuickCreateModal open={showCreate} onOpenChange={setShowCreate} onCreated={handleCreated}/>
    </>);
}
