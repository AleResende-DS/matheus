'use client';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight, Plus, Search, Users } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageContentCardBody, PageContentCardFooter, PageContentCardHeader, } from '@/components/layout/PageContentCard';
interface PatientListItem {
    id: string;
    name: string;
    cpf: string | null;
    birthDate: string | null;
    phone: string | null;
    createdAt: string;
    _count: {
        consultations: number;
    };
}
const formatCpf = (cpf: string | null) => {
    if (!cpf)
        return '-';
    const d = cpf.replace(/\D/g, '');
    if (d.length !== 11)
        return cpf;
    return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
};
const formatDate = (date: string | null) => {
    if (!date)
        return '-';
    return new Date(date).toLocaleDateString('pt-BR');
};
const formatPhone = (phone: string | null) => {
    if (!phone)
        return '-';
    const d = phone.replace(/\D/g, '');
    if (d.length === 11)
        return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
    return phone;
};
export default function PatientsPage() {
    const router = useRouter();
    const [patients, setPatients] = useState<PatientListItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [pagination, setPagination] = useState({
        page: 1,
        pageSize: 25,
        total: 0,
        totalPages: 1,
    });
    const fetchPatients = useCallback(async () => {
        setIsLoading(true);
        try {
            const res = await api.getPatients({
                page: pagination.page,
                pageSize: pagination.pageSize,
                search: search || undefined,
            });
            setPatients(res.data);
            setPagination((prev) => ({
                ...prev,
                total: res.total ?? res.data.length,
                totalPages: res.totalPages,
            }));
        }
        catch (error: any) {
            toast.error(error?.message || 'Erro ao carregar pacientes.');
        }
        finally {
            setIsLoading(false);
        }
    }, [pagination.page, pagination.pageSize, search]);
    useEffect(() => {
        const timer = setTimeout(fetchPatients, 300);
        return () => clearTimeout(timer);
    }, [fetchPatients]);
    const handleSearchChange = (value: string) => {
        setSearch(value);
        setPagination((prev) => ({ ...prev, page: 1 }));
    };
    const handlePageSizeChange = (value: string) => {
        setPagination((prev) => ({ ...prev, page: 1, pageSize: Number(value) }));
    };
    const handlePageChange = (direction: 'next' | 'prev') => {
        setPagination((prev) => {
            const nextPage = direction === 'next' ? prev.page + 1 : prev.page - 1;
            return { ...prev, page: Math.min(Math.max(nextPage, 1), prev.totalPages || nextPage) };
        });
    };
    return (<>
      
      <PageContentCardHeader>
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold leading-tight">Pacientes</h1>
          <p className="truncate text-sm text-muted-foreground">
            {patients.length} de {pagination.total} no total
          </p>
        </div>

        <Button onClick={() => router.push('/patients/new')} className="gap-2 shrink-0">
          <Plus className="h-4 w-4"/>
          Novo Paciente
        </Button>
      </PageContentCardHeader>

      
      <PageContentCardBody>
        <div className="h-full overflow-y-auto">
          
          <div className="sticky top-0 z-10 border-b bg-card/95 backdrop-blur">
            <div className="mx-auto w-full max-w-[780px] px-4 py-4">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground"/>
                <Input value={search} onChange={(e) => handleSearchChange(e.target.value)} placeholder="Buscar por nome ou CPF..." className="pl-9"/>
              </div>
            </div>
          </div>

          
          <div className="mx-auto w-full max-w-[780px] px-4 py-4">
            {isLoading ? (<div className="flex items-center justify-center py-16">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary/30 border-t-primary"/>
              </div>) : patients.length === 0 ? (<div className="flex flex-col items-center justify-center py-16 text-center">
                <Users className="mb-4 h-12 w-12 text-muted-foreground"/>
                <h3 className="text-lg font-medium">Nenhum paciente encontrado</h3>
                <p className="text-muted-foreground">
                  {search
                ? 'Tente ajustar sua busca'
                : 'Clique em "Novo Paciente" para cadastrar'}
                </p>
              </div>) : (<div className="rounded-lg border">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/50">
                      <th className="px-4 py-3 text-left font-medium">Nome</th>
                      <th className="px-4 py-3 text-left font-medium">CPF</th>
                      <th className="px-4 py-3 text-left font-medium">Nascimento</th>
                      <th className="px-4 py-3 text-left font-medium">Telefone</th>
                      <th className="px-4 py-3 text-left font-medium">Consultas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {patients.map((p) => (<tr key={p.id} onClick={() => router.push(`/patients/${p.id}`)} className="cursor-pointer border-b transition-colors hover:bg-muted/40 last:border-b-0">
                        <td className="px-4 py-3 font-medium">{p.name}</td>
                        <td className="px-4 py-3 text-muted-foreground">{formatCpf(p.cpf)}</td>
                        <td className="px-4 py-3 text-muted-foreground">{formatDate(p.birthDate)}</td>
                        <td className="px-4 py-3 text-muted-foreground">{formatPhone(p.phone)}</td>
                        <td className="px-4 py-3 text-muted-foreground">{p._count.consultations}</td>
                      </tr>))}
                  </tbody>
                </table>
              </div>)}
          </div>
        </div>
      </PageContentCardBody>

      
      <PageContentCardFooter>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Itens por página</span>
            <Select value={String(pagination.pageSize)} onValueChange={handlePageSizeChange}>
              <SelectTrigger className="w-[110px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {['10', '15', '25', '50', '100'].map((size) => (<SelectItem key={size} value={size}>
                    {size}
                  </SelectItem>))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <p className="text-sm text-muted-foreground">
              Página <span className="tabular-nums">{pagination.page}</span> de{' '}
              <span className="tabular-nums">{Math.max(1, pagination.totalPages || 0)}</span> •{' '}
              <span className="tabular-nums">{pagination.total}</span> pacientes
            </p>

            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" disabled={pagination.page === 1} onClick={() => handlePageChange('prev')} aria-label="Página anterior">
                <ChevronLeft className="h-4 w-4"/>
              </Button>
              <div className="min-w-[32px] text-center text-sm tabular-nums">{pagination.page}</div>
              <Button variant="outline" size="icon" disabled={pagination.page >= pagination.totalPages || pagination.totalPages === 0} onClick={() => handlePageChange('next')} aria-label="Próxima página">
                <ChevronRight className="h-4 w-4"/>
              </Button>
            </div>
          </div>
        </div>
      </PageContentCardFooter>
    </>);
}
