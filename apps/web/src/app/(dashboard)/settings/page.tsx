"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, Palette, ChevronRight, FileText, Loader2, Printer, } from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useTheme } from "@/contexts/theme-context";
import { useUIScale } from "@/contexts/ui-scale-context";
import { useAuth } from "@/contexts/auth-context";
import { SegmentedControl, type SegmentedControlOption } from "@/components/ui/segmented-control";
import { BillingTab } from "@/components/billing";
import { api } from "@/lib/api";
import { DeleteAccountDialog } from "./components/delete-account-dialog";
function PrintSettingsTab() {
    const { user } = useAuth();
    const [form, setForm] = useState({
        clinicName: (user as any)?.clinicName ?? "",
        zipCode: (user as any)?.zipCode ?? "",
        address: (user as any)?.address ?? "",
        addressNumber: (user as any)?.addressNumber ?? "",
        neighborhood: (user as any)?.neighborhood ?? "",
        city: (user as any)?.city ?? "",
        state: (user as any)?.state ?? "",
    });
    const [cepError, setCepError] = useState<string | null>(null);
    const [cepLoading, setCepLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    function maskCep(value: string): string {
        const digits = value.replace(/\D/g, "").slice(0, 8);
        if (digits.length <= 5)
            return digits;
        return `${digits.slice(0, 5)}-${digits.slice(5)}`;
    }
    function handleChange(field: keyof typeof form, value: string) {
        const masked = field === "zipCode" ? maskCep(value) : value;
        setForm((prev) => ({ ...prev, [field]: masked }));
        if (field === "zipCode") {
            const digits = value.replace(/\D/g, "");
            if (digits.length === 8) {
                fetchCep(digits);
            }
            else {
                setCepError(null);
            }
        }
    }
    async function fetchCep(cep: string) {
        setCepLoading(true);
        setCepError(null);
        try {
            const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
            const data = await res.json();
            if (data.erro) {
                setCepError("CEP não encontrado");
            }
            else {
                setForm((prev) => ({
                    ...prev,
                    address: data.logradouro ?? prev.address,
                    neighborhood: data.bairro ?? prev.neighborhood,
                    city: data.localidade ?? prev.city,
                    state: data.uf ?? prev.state,
                }));
            }
        }
        catch {
            setCepError("CEP não encontrado");
        }
        finally {
            setCepLoading(false);
        }
    }
    async function handleSave() {
        setSaving(true);
        try {
            await api.updateProfile(form);
            toast.success("Perfil de impressão salvo com sucesso");
        }
        catch {
            toast.error("Erro ao salvar perfil de impressão");
        }
        finally {
            setSaving(false);
        }
    }
    return (<Card>
      <CardHeader>
        <CardTitle>Perfil de Impressão</CardTitle>
        <CardDescription>
          Informações exibidas no cabeçalho dos documentos impressos
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        
        <div className="space-y-2">
          <Label htmlFor="clinicName">Nome da Clínica</Label>
          <Input id="clinicName" placeholder="Ex: Clínica São Lucas" value={form.clinicName} onChange={(e) => handleChange("clinicName", e.target.value)}/>
        </div>

        <Separator />

        
        <div className="space-y-4">
          <div>
            <Label>Endereço</Label>
            <p className="text-sm text-muted-foreground mt-1">
              Preencha o CEP para preenchimento automático
            </p>
          </div>

          
          <div className="space-y-2">
            <Label htmlFor="zipCode">CEP</Label>
            <div className="relative">
              <Input id="zipCode" placeholder="00000-000" value={form.zipCode} onChange={(e) => handleChange("zipCode", e.target.value)} className={cepError ? "border-destructive" : ""} maxLength={9}/>
              {cepLoading && (<Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground"/>)}
            </div>
            {cepError && (<p className="text-sm text-destructive">{cepError}</p>)}
          </div>

          
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2 col-span-2">
              <Label htmlFor="address">Logradouro</Label>
              <Input id="address" placeholder="Rua, Av., etc." value={form.address} onChange={(e) => handleChange("address", e.target.value)}/>
            </div>
            <div className="space-y-2">
              <Label htmlFor="addressNumber">Número</Label>
              <Input id="addressNumber" placeholder="123" value={form.addressNumber} onChange={(e) => handleChange("addressNumber", e.target.value)}/>
            </div>
          </div>

          
          <div className="space-y-2">
            <Label htmlFor="neighborhood">Bairro</Label>
            <Input id="neighborhood" placeholder="Bairro" value={form.neighborhood} onChange={(e) => handleChange("neighborhood", e.target.value)}/>
          </div>

          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="city">Cidade</Label>
              <Input id="city" placeholder="Cidade" value={form.city} onChange={(e) => handleChange("city", e.target.value)}/>
            </div>
            <div className="space-y-2">
              <Label htmlFor="state">UF</Label>
              <Input id="state" placeholder="SP" value={form.state} onChange={(e) => handleChange("state", e.target.value)} maxLength={2}/>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <Button onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
            Salvar
          </Button>
        </div>
      </CardContent>
    </Card>);
}
export default function SettingsPage() {
    const router = useRouter();
    const { theme, setTheme } = useTheme();
    const { scale, setScale } = useUIScale();
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    return (<div className="flex flex-col">
      <Header title="Configurações"/>

      <div className="flex-1 p-6">
        <Tabs defaultValue="templates" className="space-y-6">
          <TabsList>
            <TabsTrigger value="templates" className="gap-2">
              <FileText className="h-4 w-4"/>
              <span className="hidden sm:inline">Templates</span>
            </TabsTrigger>
            <TabsTrigger value="billing" className="gap-2">
              <CreditCard className="h-4 w-4"/>
              <span className="hidden sm:inline">Faturamento</span>
            </TabsTrigger>
            <TabsTrigger value="appearance" className="gap-2">
              <Palette className="h-4 w-4"/>
              <span className="hidden sm:inline">Aparência</span>
            </TabsTrigger>
            <TabsTrigger value="print" className="gap-2">
              <Printer className="h-4 w-4"/>
              <span className="hidden sm:inline">Impressão</span>
            </TabsTrigger>
          </TabsList>

          
          <TabsContent value="templates" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="cursor-pointer hover:border-primary/50 transition-colors" onClick={() => router.push("/settings/templates")}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center">
                          <FileText className="h-5 w-5 text-muted-foreground"/>
                        </div>
                        <div>
                          <CardTitle className="text-lg">Templates de Documentos</CardTitle>
                          <CardDescription>
                            Configure templates para geração de documentos
                          </CardDescription>
                        </div>
                      </div>
                      <ChevronRight className="h-5 w-5 text-muted-foreground"/>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      Crie e gerencie templates customizados para SOAP, atestados,
                      prescrições e outros documentos médicos.
                    </p>
                  </CardContent>
                </Card>
            </div>
          </TabsContent>

          
          <TabsContent value="billing">
            <BillingTab />
          </TabsContent>

          
          <TabsContent value="appearance">
            <Card>
              <CardHeader>
                <CardTitle>Aparência</CardTitle>
                <CardDescription>
                  Personalize a aparência do sistema
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                
                <div className="space-y-4">
                  <div>
                    <Label>Tema</Label>
                    <p className="text-sm text-muted-foreground mt-1">
                      Escolha o tema de cores da interface
                    </p>
                  </div>
                  <SegmentedControl options={[
            { value: 'light', label: 'Claro' },
            { value: 'dark', label: 'Escuro' },
            { value: 'system', label: 'Sistema' },
        ] as SegmentedControlOption<'light' | 'dark' | 'system'>[]} value={theme} onChange={setTheme} aria-label="Tema da interface" className="w-full md:w-auto"/>
                </div>

                <Separator />

                
                <div className="space-y-4">
                  <div>
                    <Label>Tamanho da Interface</Label>
                    <p className="text-sm text-muted-foreground mt-1">
                      Ajusta tamanho de textos, espaçamentos e componentes
                    </p>
                  </div>
                  <SegmentedControl options={[
            { value: 'compact', label: 'Compacto' },
            { value: 'normal', label: 'Normal' },
            { value: 'comfortable', label: 'Confortável' },
        ] as SegmentedControlOption<'compact' | 'normal' | 'comfortable'>[]} value={scale} onChange={setScale} aria-label="Tamanho da interface" className="w-full md:w-auto"/>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          
          <TabsContent value="print">
            <PrintSettingsTab />
          </TabsContent>
        </Tabs>

        
        <Card className="mt-10 border-destructive/40">
          <CardHeader>
            <CardTitle className="text-destructive">Zona de perigo</CardTitle>
            <CardDescription>
              Excluir sua conta é irreversível após 14 dias. Antes disso, você pode reverter
              fazendo login.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="destructive" onClick={() => setDeleteDialogOpen(true)}>
              Excluir minha conta
            </Button>
          </CardContent>
        </Card>

        <DeleteAccountDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}/>
      </div>
    </div>);
}
