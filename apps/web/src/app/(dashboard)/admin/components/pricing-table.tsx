"use client";
import { useState } from "react";
import { Plus, Pencil, Trash2, Check, X, Lock } from "lucide-react";
import { useAdminPricing, useCreatePricing, useUpdatePricing, useDeletePricing, } from "@/hooks/use-admin";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { AiModelPricing } from "@/types/admin";
interface AddForm {
    provider: string;
    model: string;
    inputPricePer1MTokens: string;
    outputPricePer1MTokens: string;
    audioInputPricePer1MTokens: string;
    supportsAudio: boolean;
}
interface EditForm {
    inputPricePer1MTokens: string;
    outputPricePer1MTokens: string;
    audioInputPricePer1MTokens: string;
    supportsAudio: boolean;
}
const emptyAddForm: AddForm = {
    provider: "",
    model: "",
    inputPricePer1MTokens: "",
    outputPricePer1MTokens: "",
    audioInputPricePer1MTokens: "",
    supportsAudio: false,
};
export function PricingTable() {
    const { data, isLoading } = useAdminPricing();
    const createMutation = useCreatePricing();
    const updateMutation = useUpdatePricing();
    const deleteMutation = useDeletePricing();
    const [isAdding, setIsAdding] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [form, setForm] = useState<AddForm>(emptyAddForm);
    const [editForm, setEditForm] = useState<EditForm>({
        inputPricePer1MTokens: "",
        outputPricePer1MTokens: "",
        audioInputPricePer1MTokens: "",
        supportsAudio: false,
    });
    function handleStartEdit(row: AiModelPricing) {
        setEditingId(row.id);
        setEditForm({
            inputPricePer1MTokens: String(row.inputPricePer1MTokens),
            outputPricePer1MTokens: String(row.outputPricePer1MTokens),
            audioInputPricePer1MTokens: row.audioInputPricePer1MTokens != null ? String(row.audioInputPricePer1MTokens) : "",
            supportsAudio: row.supportsAudio,
        });
    }
    function handleCancelEdit() {
        setEditingId(null);
    }
    function handleSaveEdit(id: string) {
        const audioPrice = editForm.supportsAudio && editForm.audioInputPricePer1MTokens
            ? parseFloat(editForm.audioInputPricePer1MTokens)
            : null;
        updateMutation.mutate({
            id,
            body: {
                inputPricePer1MTokens: parseFloat(editForm.inputPricePer1MTokens),
                outputPricePer1MTokens: parseFloat(editForm.outputPricePer1MTokens),
                audioInputPricePer1MTokens: audioPrice,
                supportsAudio: editForm.supportsAudio,
            },
        }, {
            onSuccess: () => setEditingId(null),
        });
    }
    function handleToggleActive(row: AiModelPricing) {
        updateMutation.mutate({ id: row.id, body: { isActive: !row.isActive } });
    }
    function handleDelete(id: string) {
        deleteMutation.mutate(id);
    }
    function handleAdd() {
        const audioPrice = form.supportsAudio && form.audioInputPricePer1MTokens
            ? parseFloat(form.audioInputPricePer1MTokens)
            : null;
        createMutation.mutate({
            provider: form.provider.trim(),
            model: form.model.trim(),
            inputPricePer1MTokens: parseFloat(form.inputPricePer1MTokens),
            outputPricePer1MTokens: parseFloat(form.outputPricePer1MTokens),
            audioInputPricePer1MTokens: audioPrice,
            supportsAudio: form.supportsAudio,
        }, {
            onSuccess: () => {
                setIsAdding(false);
                setForm(emptyAddForm);
            },
        });
    }
    function handleCancelAdd() {
        setIsAdding(false);
        setForm(emptyAddForm);
    }
    const rows: AiModelPricing[] = data ?? [];
    return (<Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-semibold">Precificação de Modelos AI</CardTitle>
        {!isAdding && (<Button size="sm" variant="outline" onClick={() => setIsAdding(true)}>
            <Plus className="h-3.5 w-3.5 mr-1"/>
            Adicionar
          </Button>)}
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Provider</TableHead>
              <TableHead>Model</TableHead>
              <TableHead className="text-right">Input $/1M</TableHead>
              <TableHead className="text-right">Audio $/1M</TableHead>
              <TableHead className="text-right">Output $/1M</TableHead>
              <TableHead className="text-center">Ativo</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isAdding && (<TableRow>
                <TableCell>
                  <Input className="h-7 text-xs" placeholder="ex: openai" value={form.provider} onChange={(e) => setForm((f) => ({ ...f, provider: e.target.value }))}/>
                </TableCell>
                <TableCell>
                  <Input className="h-7 text-xs" placeholder="ex: gpt-4o" value={form.model} onChange={(e) => setForm((f) => ({ ...f, model: e.target.value }))}/>
                </TableCell>
                <TableCell>
                  <Input className="h-7 text-xs text-right" type="number" step="0.01" placeholder="0.00" value={form.inputPricePer1MTokens} onChange={(e) => setForm((f) => ({ ...f, inputPricePer1MTokens: e.target.value }))}/>
                </TableCell>
                <TableCell>
                  {form.supportsAudio ? (<Input className="h-7 text-xs text-right" type="number" step="0.01" placeholder="0.00" value={form.audioInputPricePer1MTokens} onChange={(e) => setForm((f) => ({ ...f, audioInputPricePer1MTokens: e.target.value }))}/>) : (<span className="block text-xs text-center text-muted-foreground">—</span>)}
                </TableCell>
                <TableCell>
                  <Input className="h-7 text-xs text-right" type="number" step="0.01" placeholder="0.00" value={form.outputPricePer1MTokens} onChange={(e) => setForm((f) => ({ ...f, outputPricePer1MTokens: e.target.value }))}/>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1.5">
                    <Switch checked={form.supportsAudio} onCheckedChange={(checked) => setForm((f) => ({ ...f, supportsAudio: checked }))}/>
                    <span className="text-[10px] text-muted-foreground">Áudio</span>
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Button size="icon" variant="ghost" className="h-7 w-7" disabled={createMutation.isPending ||
                !form.provider.trim() ||
                !form.model.trim() ||
                !form.inputPricePer1MTokens ||
                !form.outputPricePer1MTokens} onClick={handleAdd}>
                      <Check className="h-3.5 w-3.5 text-emerald-600"/>
                    </Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={handleCancelAdd}>
                      <X className="h-3.5 w-3.5 text-muted-foreground"/>
                    </Button>
                  </div>
                </TableCell>
              </TableRow>)}

            {isLoading
            ? Array.from({ length: 4 }).map((_, i) => (<TableRow key={i}>
                    {Array.from({ length: 7 }).map((__, j) => (<TableCell key={j}>
                        <Skeleton className="h-4 w-full"/>
                      </TableCell>))}
                  </TableRow>))
            : rows.map((row) => (<TableRow key={row.id}>
                    <TableCell className="text-xs font-medium">{row.provider}</TableCell>
                    <TableCell className="text-xs">{row.model}</TableCell>

                    {editingId === row.id ? (<>
                        <TableCell>
                          <Input className="h-7 text-xs text-right" type="number" step="0.01" value={editForm.inputPricePer1MTokens} onChange={(e) => setEditForm((f) => ({
                        ...f,
                        inputPricePer1MTokens: e.target.value,
                    }))}/>
                        </TableCell>
                        <TableCell>
                          {editForm.supportsAudio ? (<Input className="h-7 text-xs text-right" type="number" step="0.01" value={editForm.audioInputPricePer1MTokens} onChange={(e) => setEditForm((f) => ({
                            ...f,
                            audioInputPricePer1MTokens: e.target.value,
                        }))}/>) : (<span className="block text-xs text-center text-muted-foreground">—</span>)}
                        </TableCell>
                        <TableCell>
                          <Input className="h-7 text-xs text-right" type="number" step="0.01" value={editForm.outputPricePer1MTokens} onChange={(e) => setEditForm((f) => ({
                        ...f,
                        outputPricePer1MTokens: e.target.value,
                    }))}/>
                        </TableCell>
                      </>) : (<>
                        <TableCell className="text-xs text-right tabular-nums">
                          ${row.inputPricePer1MTokens.toFixed(2)}
                        </TableCell>
                        <TableCell className="text-xs text-right tabular-nums">
                          {row.supportsAudio && row.audioInputPricePer1MTokens != null
                        ? `$${row.audioInputPricePer1MTokens.toFixed(2)}`
                        : "—"}
                        </TableCell>
                        <TableCell className="text-xs text-right tabular-nums">
                          ${row.outputPricePer1MTokens.toFixed(2)}
                        </TableCell>
                      </>)}

                    <TableCell className="text-center">
                      {editingId === row.id ? (<div className="flex items-center justify-center gap-1.5">
                          <Switch checked={editForm.supportsAudio} onCheckedChange={(checked) => setEditForm((f) => ({ ...f, supportsAudio: checked }))}/>
                          <span className="text-[10px] text-muted-foreground">Áudio</span>
                        </div>) : (<Switch checked={row.isActive} onCheckedChange={() => handleToggleActive(row)} disabled={updateMutation.isPending}/>)}
                    </TableCell>

                    <TableCell className="text-right">
                      {editingId === row.id ? (<div className="flex items-center justify-end gap-1">
                          <Button size="icon" variant="ghost" className="h-7 w-7" disabled={updateMutation.isPending} onClick={() => handleSaveEdit(row.id)}>
                            <Check className="h-3.5 w-3.5 text-emerald-600"/>
                          </Button>
                          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={handleCancelEdit}>
                            <X className="h-3.5 w-3.5 text-muted-foreground"/>
                          </Button>
                        </div>) : (<div className="flex items-center justify-end gap-1">
                          {row.isDefault && (<span className="inline-flex items-center gap-0.5 text-[10px] text-muted-foreground mr-1">
                              <Lock className="h-3 w-3"/>
                              Padrão
                            </span>)}
                          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleStartEdit(row)}>
                            <Pencil className="h-3.5 w-3.5"/>
                          </Button>
                          {!row.isDefault && (<Button size="icon" variant="ghost" className="h-7 w-7" disabled={deleteMutation.isPending} onClick={() => handleDelete(row.id)}>
                              <Trash2 className="h-3.5 w-3.5 text-red-500"/>
                            </Button>)}
                        </div>)}
                    </TableCell>
                  </TableRow>))}

            {!isLoading && rows.length === 0 && !isAdding && (<TableRow>
                <TableCell colSpan={7} className="text-center text-xs text-muted-foreground py-6">
                  Nenhum modelo cadastrado.
                </TableCell>
              </TableRow>)}
          </TableBody>
        </Table>
      </CardContent>
    </Card>);
}
