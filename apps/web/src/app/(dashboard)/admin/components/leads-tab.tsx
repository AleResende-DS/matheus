"use client";
import { useState } from "react";
import { Search, X, ArrowUpDown, MoreHorizontal, Gift, XCircle } from "lucide-react";
import { useAdminLeads, useAdminSpecialties } from "@/hooks/use-admin";
import { useDebounce } from "@/hooks/use-debounce";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, } from "@/components/ui/dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import { toast } from "sonner";
import type { AdminLead } from "@/types/admin";
const PAGE_SIZE = 20;
const STATUS_OPTIONS: Record<string, string> = {
    paying: "Pagante",
    trial: "Trial",
    free_phase1: "Free (Phase 1)",
    free: "Free",
    cancelled: "Cancelado",
    complimentary: "Cortesia",
};
const CONSULTATION_RANGES = ["0", "1-5", "6-20", "20+"];
const AVATAR_COLORS = [
    "bg-rose-500",
    "bg-pink-500",
    "bg-fuchsia-500",
    "bg-purple-500",
    "bg-violet-500",
    "bg-indigo-500",
    "bg-blue-500",
    "bg-sky-500",
    "bg-cyan-500",
    "bg-teal-500",
    "bg-emerald-500",
    "bg-green-500",
    "bg-lime-500",
    "bg-yellow-500",
    "bg-amber-500",
    "bg-orange-500",
];
function getInitials(name: string): string {
    return name
        .split(" ")
        .map((w) => w[0])
        .filter(Boolean)
        .slice(0, 2)
        .join("")
        .toUpperCase();
}
function hashColor(name: string): string {
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = (hash * 31 + name.charCodeAt(i)) | 0;
    }
    return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}
function getStatusBadge(lead: AdminLead) {
    const { planStatus, trialPhase, trialPhase2StartsAt } = lead;
    if (planStatus === "ACTIVE") {
        return <Badge className="border-emerald-200 bg-emerald-100 text-emerald-700">Pagante</Badge>;
    }
    if (planStatus === "COMPLIMENTARY") {
        return <Badge className="border-violet-200 bg-violet-100 text-violet-700">Cortesia</Badge>;
    }
    if (planStatus === "CANCELLED") {
        return <Badge className="border-red-200 bg-red-100 text-red-700">Cancelado</Badge>;
    }
    if (trialPhase === "PHASE_2") {
        let daysLeft: number | null = null;
        if (trialPhase2StartsAt) {
            const start = new Date(trialPhase2StartsAt);
            const end = new Date(start);
            end.setDate(end.getDate() + 7);
            daysLeft = Math.max(0, Math.ceil((end.getTime() - Date.now()) / 86400000));
        }
        return (<Badge className="border-amber-200 bg-amber-100 text-amber-700">
        Trial{daysLeft !== null ? ` (${daysLeft}d)` : ""}
      </Badge>);
    }
    if (trialPhase === "PHASE_1") {
        return <Badge className="border-indigo-200 bg-indigo-100 text-indigo-700">Free (Phase 1)</Badge>;
    }
    return <Badge className="border-gray-200 bg-gray-100 text-gray-600">Free</Badge>;
}
export function LeadsTab() {
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState<string>("");
    const [specialty, setSpecialty] = useState<string>("");
    const [consultationsRange, setConsultationsRange] = useState<string>("");
    const [page, setPage] = useState(1);
    const [sortBy, setSortBy] = useState<string>("");
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
    const [grantDialogOpen, setGrantDialogOpen] = useState(false);
    const [grantTarget, setGrantTarget] = useState<AdminLead | null>(null);
    const [grantDays, setGrantDays] = useState<string>("");
    const [grantReason, setGrantReason] = useState("");
    const [grantLoading, setGrantLoading] = useState(false);
    const debouncedSearch = useDebounce(search, 300);
    const { data, isLoading, refetch } = useAdminLeads({
        search: debouncedSearch || undefined,
        status: status || undefined,
        specialty: specialty || undefined,
        consultationsRange: consultationsRange || undefined,
        page,
        pageSize: PAGE_SIZE,
        sortBy: sortBy || undefined,
        sortOrder: sortBy ? sortOrder : undefined,
    });
    const { data: specialties } = useAdminSpecialties();
    const leads = data?.data ?? [];
    const total = data?.total ?? 0;
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const activeFilters = [
        status && { key: "status", label: STATUS_OPTIONS[status] ?? status, clear: () => setStatus("") },
        specialty && { key: "specialty", label: specialty, clear: () => setSpecialty("") },
        consultationsRange && { key: "range", label: `Consultas: ${consultationsRange}`, clear: () => setConsultationsRange("") },
    ].filter(Boolean) as {
        key: string;
        label: string;
        clear: () => void;
    }[];
    function clearAllFilters() {
        setStatus("");
        setSpecialty("");
        setConsultationsRange("");
        setPage(1);
    }
    function handleSort(column: string) {
        if (sortBy === column) {
            setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
        }
        else {
            setSortBy(column);
            setSortOrder("asc");
        }
        setPage(1);
    }
    function handleSearchChange(value: string) {
        setSearch(value);
        setPage(1);
    }
    function openGrantDialog(lead: AdminLead) {
        setGrantTarget(lead);
        setGrantDays("");
        setGrantReason("");
        setGrantDialogOpen(true);
    }
    async function handleGrant() {
        if (!grantTarget)
            return;
        setGrantLoading(true);
        try {
            const expiresAt = grantDays
                ? new Date(Date.now() + Number(grantDays) * 86400000).toISOString().split("T")[0]
                : undefined;
            await api.grantComplimentary(grantTarget.id, { expiresAt, reason: grantReason || undefined });
            toast.success(`Cortesia concedida para ${grantTarget.name}`);
            setGrantDialogOpen(false);
            refetch();
        }
        catch {
            toast.error("Erro ao conceder cortesia");
        }
        finally {
            setGrantLoading(false);
        }
    }
    async function handleRevoke(lead: AdminLead) {
        try {
            await api.revokeComplimentary(lead.id);
            toast.success(`Cortesia revogada de ${lead.name}`);
            refetch();
        }
        catch {
            toast.error("Erro ao revogar cortesia");
        }
    }
    const SortableHeader = ({ column, children }: {
        column: string;
        children: React.ReactNode;
    }) => (<button className="flex items-center gap-1 hover:text-foreground transition-colors" onClick={() => handleSort(column)}>
      {children}
      <ArrowUpDown className={cn("h-3.5 w-3.5", sortBy === column ? "text-foreground" : "text-muted-foreground/50")}/>
    </button>);
    return (<div className="space-y-4">
      
      <Card>
        <CardContent className="pt-4 pb-4 space-y-3">
          <div className="flex flex-wrap gap-3">
            
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"/>
              <Input placeholder="Buscar por nome ou email…" value={search} onChange={(e) => handleSearchChange(e.target.value)} className="pl-9"/>
            </div>

            
            <Select value={status} onValueChange={(v) => { setStatus(v === "all" ? "" : v); setPage(1); }}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder="Status"/>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os status</SelectItem>
                {Object.entries(STATUS_OPTIONS).map(([value, label]) => (<SelectItem key={value} value={value}>{label}</SelectItem>))}
              </SelectContent>
            </Select>

            
            <Select value={specialty} onValueChange={(v) => { setSpecialty(v === "all" ? "" : v); setPage(1); }}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder="Especialidade"/>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                {(specialties ?? []).map((s: string) => (<SelectItem key={s} value={s}>{s}</SelectItem>))}
              </SelectContent>
            </Select>

            
            <Select value={consultationsRange} onValueChange={(v) => { setConsultationsRange(v === "all" ? "" : v); setPage(1); }}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Consultas"/>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as consultas</SelectItem>
                {CONSULTATION_RANGES.map((r) => (<SelectItem key={r} value={r}>{r} consultas</SelectItem>))}
              </SelectContent>
            </Select>
          </div>

          
          {activeFilters.length > 0 && (<div className="flex flex-wrap items-center gap-2">
              {activeFilters.map((f) => (<Badge key={f.key} variant="secondary" className="flex items-center gap-1 pr-1 cursor-default">
                  {f.label}
                  <button onClick={f.clear} className="ml-0.5 rounded-full hover:bg-muted-foreground/20 p-0.5" aria-label={`Remover filtro ${f.label}`}>
                    <X className="h-3 w-3"/>
                  </button>
                </Badge>))}
              <Button variant="ghost" size="sm" className="h-6 text-xs px-2" onClick={clearAllFilters}>
                Limpar filtros
              </Button>
            </div>)}
        </CardContent>
      </Card>

      
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4 w-10">#</TableHead>
                <TableHead>
                  <SortableHeader column="name">Nome</SortableHeader>
                </TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Telefone</TableHead>
                <TableHead>Especialidade</TableHead>
                <TableHead>
                  <SortableHeader column="planStatus">Status</SortableHeader>
                </TableHead>
                <TableHead>
                  <SortableHeader column="consultationCount">Consultas</SortableHeader>
                </TableHead>
                <TableHead>Cadastro</TableHead>
                <TableHead className="w-10"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (Array.from({ length: 8 }).map((_, i) => (<TableRow key={i}>
                    {Array.from({ length: 9 }).map((_, j) => (<TableCell key={j}>
                        <Skeleton className="h-4 w-full"/>
                      </TableCell>))}
                  </TableRow>))) : leads.length === 0 ? (<TableRow>
                  <TableCell colSpan={9} className="text-center py-12 text-muted-foreground">
                    Nenhum lead encontrado.
                  </TableCell>
                </TableRow>) : (leads.map((lead, idx) => {
            const rowNumber = (page - 1) * PAGE_SIZE + idx + 1;
            const color = hashColor(lead.name);
            return (<TableRow key={lead.id}>
                      <TableCell className="pl-4 text-muted-foreground text-xs">{rowNumber}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <Avatar className="h-7 w-7">
                            <AvatarFallback className={cn("text-[10px] font-semibold text-white", color)}>
                              {getInitials(lead.name)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="font-medium text-sm">{lead.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{lead.email}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {lead.phone ?? <span className="text-muted-foreground/50">—</span>}
                      </TableCell>
                      <TableCell className="text-sm">
                        {lead.specialty ?? <span className="text-muted-foreground/50">—</span>}
                      </TableCell>
                      <TableCell>{getStatusBadge(lead)}</TableCell>
                      <TableCell className="text-sm tabular-nums">{lead.consultationCount}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {new Date(lead.createdAt).toLocaleDateString("pt-BR")}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-7 w-7 p-0">
                              <MoreHorizontal className="h-4 w-4"/>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {lead.planStatus !== "COMPLIMENTARY" ? (<DropdownMenuItem onClick={() => openGrantDialog(lead)}>
                                <Gift className="h-4 w-4 mr-2"/>
                                Conceder cortesia
                              </DropdownMenuItem>) : (<DropdownMenuItem onClick={() => handleRevoke(lead)} className="text-red-600">
                                <XCircle className="h-4 w-4 mr-2"/>
                                Revogar cortesia
                              </DropdownMenuItem>)}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>);
        }))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {isLoading ? (<Skeleton className="h-4 w-32 inline-block"/>) : (`${total} lead${total !== 1 ? "s" : ""} encontrado${total !== 1 ? "s" : ""}`)}
        </span>

        <div className="flex items-center gap-1">
          <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1 || isLoading}>
            Anterior
          </Button>

          {Array.from({ length: totalPages }, (_, i) => i + 1)
            .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
            .reduce<(number | "…")[]>((acc, p, i, arr) => {
            if (i > 0 && p - (arr[i - 1] as number) > 1)
                acc.push("…");
            acc.push(p);
            return acc;
        }, [])
            .map((p, i) => p === "…" ? (<span key={`ellipsis-${i}`} className="px-1">…</span>) : (<Button key={p} variant={p === page ? "default" : "outline"} size="sm" className="w-8 px-0" onClick={() => setPage(p as number)} disabled={isLoading}>
                  {p}
                </Button>))}

          <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages || isLoading}>
            Próximo
          </Button>
        </div>
      </div>
      
      <Dialog open={grantDialogOpen} onOpenChange={setGrantDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Conceder acesso cortesia</DialogTitle>
            <DialogDescription>
              {grantTarget?.name} ({grantTarget?.email})
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Duração</Label>
              <Select value={grantDays || "permanent"} onValueChange={(v) => setGrantDays(v === "permanent" ? "" : v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a duração"/>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="permanent">Permanente</SelectItem>
                  <SelectItem value="15">15 dias</SelectItem>
                  <SelectItem value="30">30 dias</SelectItem>
                  <SelectItem value="45">45 dias</SelectItem>
                  <SelectItem value="60">60 dias</SelectItem>
                  <SelectItem value="90">90 dias</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Motivo (opcional)</Label>
              <Input placeholder="Ex: Representante comercial, parceiro..." value={grantReason} onChange={(e) => setGrantReason(e.target.value)}/>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setGrantDialogOpen(false)} disabled={grantLoading}>
              Cancelar
            </Button>
            <Button onClick={handleGrant} disabled={grantLoading}>
              {grantLoading ? "Concedendo..." : "Conceder"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>);
}
