"use client";
import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, FileText, Loader2, Plus, Search, Square, SquareCheck, Star, Sparkles, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, } from "@/components/ui/tooltip";
import { useTemplatePreferences } from "@/hooks/use-template-preferences";
import { isNoAiTemplateKey } from "@yourbrand/shared";
type DocumentTemplate = {
    id: string;
    key: string;
    name: string;
    description?: string | null;
};
export function GenerateDocumentsModal(props: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    consultationId: string;
    canGenerate: boolean;
    isRecording?: boolean;
    onRequestTranscription?: () => Promise<void>;
    onGenerated: (templates: {
        id: string;
        key: string;
        name: string;
    }[]) => void;
    onStreamChunk?: (templateKey: string, chunk: string) => void;
    onDocumentReady?: (templateKey: string, documentId: string, finalMarkdown: string) => void;
}) {
    const { open, onOpenChange, consultationId, canGenerate, isRecording, onRequestTranscription, onGenerated, onStreamChunk, onDocumentReady } = props;
    const templatePreferences = useTemplatePreferences();
    const [search, setSearch] = useState("");
    const [templates, setTemplates] = useState<DocumentTemplate[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [selectedTemplateIds, setSelectedTemplateIds] = useState<string[]>([]);
    const [isGenerating, setIsGenerating] = useState(false);
    const [favoriteTemplateIds, setFavoriteTemplateIds] = useState<string[]>([]);
    const [rememberChoice, setRememberChoice] = useState(false);
    const [progressMessage, setProgressMessage] = useState<string>("");
    const loadTemplates = async () => {
        setIsLoading(true);
        try {
            const result = await api.listDocumentTemplates({});
            setTemplates(result || []);
        }
        catch (error: unknown) {
            console.error(error);
            toast.error(getErrorMessage(error, "Erro ao carregar templates"));
            setTemplates([]);
        }
        finally {
            setIsLoading(false);
        }
    };
    useEffect(() => {
        if (!open)
            return;
        loadTemplates();
    }, [open]);
    useEffect(() => {
        if (!open)
            return;
        const remember = templatePreferences.getRememberChoice();
        setRememberChoice(remember);
        if (remember) {
            setSelectedTemplateIds(templatePreferences.getRememberedTemplateIds());
        }
        else {
            setSelectedTemplateIds([]);
        }
    }, [open, templatePreferences]);
    useEffect(() => {
        if (!open)
            return;
        setFavoriteTemplateIds(templatePreferences.getFavoriteTemplateIds());
    }, [open, templatePreferences]);
    const favoriteIdSet = useMemo(() => new Set(favoriteTemplateIds), [favoriteTemplateIds]);
    const toggleFavorite = (templateId: string) => {
        const id = String(templateId || "").trim();
        if (!id)
            return;
        const next = templatePreferences.toggleFavoriteTemplateId(id);
        setFavoriteTemplateIds(next);
    };
    const selectedTemplates = useMemo(() => {
        if (!selectedTemplateIds.length)
            return [];
        const set = new Set(selectedTemplateIds);
        return templates.filter((t) => set.has(t.id));
    }, [selectedTemplateIds, templates]);
    const toggleSelected = (templateId: string) => {
        const id = String(templateId || "").trim();
        if (!id)
            return;
        setSelectedTemplateIds((prev) => {
            const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
            if (rememberChoice)
                templatePreferences.setRememberedTemplateIds(next);
            return next;
        });
    };
    useEffect(() => {
        if (!open)
            return;
        if (!rememberChoice)
            return;
        if (!templates.length)
            return;
        setSelectedTemplateIds((prev) => {
            const templateIdSet = new Set(templates.map((t) => t.id));
            const next = prev.filter((id) => templateIdSet.has(id));
            if (next.length !== prev.length)
                templatePreferences.setRememberedTemplateIds(next);
            return next;
        });
    }, [open, rememberChoice, templatePreferences, templates]);
    const handleRememberChoiceChange = (checked: boolean) => {
        const next = Boolean(checked);
        setRememberChoice(next);
        templatePreferences.setRememberChoice(next);
        if (next) {
            templatePreferences.setRememberedTemplateIds(selectedTemplateIds);
        }
        else {
            templatePreferences.clearRememberedTemplateIds();
        }
    };
    const filteredTemplates = useMemo(() => {
        const term = search.trim().toLowerCase();
        if (!term)
            return templates;
        return templates.filter((t) => {
            const name = t.name?.toLowerCase() || "";
            const description = t.description?.toLowerCase() || "";
            const key = t.key?.toLowerCase() || "";
            return name.includes(term) || description.includes(term) || key.includes(term);
        });
    }, [search, templates]);
    const orderedFilteredTemplates = useMemo(() => {
        const collator = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });
        const list = [...filteredTemplates];
        list.sort((a, b) => {
            const aFav = favoriteIdSet.has(a.id);
            const bFav = favoriteIdSet.has(b.id);
            if (aFav !== bFav)
                return aFav ? -1 : 1;
            const nameCmp = collator.compare(a.name || "", b.name || "");
            if (nameCmp !== 0)
                return nameCmp;
            const keyCmp = collator.compare(a.key || "", b.key || "");
            if (keyCmp !== 0)
                return keyCmp;
            return collator.compare(a.id, b.id);
        });
        return list;
    }, [favoriteIdSet, filteredTemplates]);
    const handleGenerate = async () => {
        if (!selectedTemplateIds.length) {
            toast.error("Selecione pelo menos 1 template");
            return;
        }
        setIsGenerating(true);
        setProgressMessage("");
        try {
            const selectedTemplates = templates.filter((t) => selectedTemplateIds.includes(t.id));
            const hasAiTemplates = selectedTemplates.some((t) => !isNoAiTemplateKey(t.key));
            if (hasAiTemplates) {
                if (isRecording && onRequestTranscription) {
                    setProgressMessage("Transcrevendo áudio atual...");
                    try {
                        await onRequestTranscription();
                    }
                    catch (error: unknown) {
                        console.error("Error during intermediate transcription:", error);
                        toast.error(getErrorMessage(error, "Erro ao transcrever áudio"));
                        setIsGenerating(false);
                        setProgressMessage("");
                        return;
                    }
                }
                else if (!canGenerate) {
                    toast.error("Necessário: transcrição não vazia e (áudio >= 1min ou áudio enviado)");
                    setIsGenerating(false);
                    setProgressMessage("");
                    return;
                }
            }
            onOpenChange(false);
            onGenerated(selectedTemplates);
            Promise.all(selectedTemplates.map(async (template) => {
                try {
                    let accumulated = '';
                    for await (const event of api.generateMarkdownDocumentStream(consultationId, template.id)) {
                        if (event.type === 'chunk') {
                            accumulated += event.text;
                            onStreamChunk?.(template.key, event.text);
                        }
                        else if (event.type === 'done') {
                            onDocumentReady?.(template.key, event.documentId, accumulated);
                            return { templateId: template.id, documentId: event.documentId, error: null };
                        }
                        else if (event.type === 'error') {
                            throw new Error(event.error);
                        }
                    }
                    return { templateId: template.id, documentId: null, error: null };
                }
                catch (error: unknown) {
                    console.error(error);
                    toast.error(getErrorMessage(error, `Erro ao gerar ${template.name}`));
                    return { templateId: template.id, documentId: null, error };
                }
            })).then((results) => {
                const successCount = results.filter((r) => r.documentId).length;
                if (successCount > 0) {
                    toast.success(successCount > 1 ? `${successCount} documentos gerados` : "Documento gerado");
                }
                else if (results.length > 0) {
                    toast.error("Todos os documentos falharam ao serem gerados");
                }
            }).catch((error: unknown) => {
                console.error(error);
                toast.error(getErrorMessage(error, "Erro ao gerar documentos"));
            });
        }
        catch (error: unknown) {
            console.error(error);
            toast.error(getErrorMessage(error, "Erro ao gerar documento"));
        }
        finally {
            setIsGenerating(false);
            setProgressMessage("");
        }
    };
    return (<Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[90vh] max-w-5xl border-0 bg-gradient-to-br from-background via-background to-primary/[0.02] p-0 shadow-2xl">
          
          <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-50"/>
          
          
          <div className="pointer-events-none absolute inset-0 -z-10">
            <div className="animate-pulse-slow absolute -left-20 -top-20 h-64 w-64 rounded-full bg-primary/5 blur-3xl"/>
            <div className="animate-pulse-slow absolute -bottom-20 -right-20 h-64 w-64 rounded-full bg-teal-500/5 blur-3xl animation-delay-2000"/>
          </div>

          <div className="relative flex max-h-[90vh] flex-col overflow-hidden p-6">
            <DialogHeader className="relative space-y-3 pb-6">
              <DialogTitle className="flex items-center gap-3 text-2xl font-bold tracking-tight">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary shadow-lg shadow-primary/20">
                  <Sparkles className="h-5 w-5 text-primary-foreground"/>
                </div>
                <span>Gerar documentos</span>
              </DialogTitle>
              <DialogDescription className="text-base leading-relaxed text-muted-foreground/90">
                Selecione templates e deixe a IA criar documentos profissionais. Personalize depois.
              </DialogDescription>
            </DialogHeader>

            <div className="grid min-h-0 flex-1 gap-5 overflow-visible lg:grid-cols-[7fr,3fr]">
              
              <div className="flex min-h-0 min-w-0 flex-col space-y-3">
                <div className="relative flex-shrink-0">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60"/>
                  <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar template…" className="h-11 border-border/50 pl-10 transition-all placeholder:text-muted-foreground/60 focus:border-primary/40 focus:ring-2 focus:ring-primary/20 focus:ring-offset-0"/>
                </div>

                <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto pr-2 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-border/40">
                  {isLoading ? (<div className="flex items-center justify-center py-12">
                      <Loader2 className="h-6 w-6 animate-spin text-primary"/>
                    </div>) : orderedFilteredTemplates.length === 0 ? (<div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                      <div className="rounded-full bg-muted/50 p-4">
                        <FileText className="h-6 w-6 text-muted-foreground/60"/>
                      </div>
                      <p className="text-sm text-muted-foreground">Nenhum template encontrado.</p>
                    </div>) : (orderedFilteredTemplates.map((t, index) => {
            const isSelected = selectedTemplateIds.includes(t.id);
            const isFavorite = favoriteIdSet.has(t.id);
            return (<div key={t.id} role="button" tabIndex={0} onClick={() => toggleSelected(t.id)} onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        toggleSelected(t.id);
                    }
                }} style={{
                    animationDelay: `${index * 30}ms`,
                }} className={cn("group relative flex w-full cursor-pointer items-center justify-between gap-3 overflow-hidden rounded-xl border p-4 text-left transition-all duration-300 animate-in fade-in slide-in-from-bottom-2", "hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5", "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2", isSelected
                    ? "border-primary/60 bg-gradient-to-br from-primary/[0.08] to-primary/[0.03] shadow-md shadow-primary/5"
                    : "border-border/50 bg-card/50 backdrop-blur-sm")}>
                          
                          <div className={cn("pointer-events-none absolute inset-0 bg-gradient-to-r from-primary/0 via-primary/5 to-primary/0 opacity-0 transition-opacity duration-500 group-hover:opacity-100")}/>
                          
                          <div className="relative z-10 min-w-0 flex-1">
                            <div className="flex items-start gap-2">
                              {isFavorite && (<Star className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-amber-500 animate-in zoom-in" fill="currentColor"/>)}
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-semibold leading-tight">{t.name}</p>
                                <p className="mt-1 truncate text-xs leading-tight text-muted-foreground/80" title={t.description || "Sem descrição"}>
                                  {t.description || "Sem descrição"}
                                </p>
                              </div>
                            </div>
                          </div>
                          
                          <div className="relative z-10 flex flex-shrink-0 items-center gap-2">
                            <Button type="button" variant="ghost" size="icon" className={cn("h-8 w-8 transition-all hover:scale-110", isFavorite && "text-amber-500 hover:text-amber-600")} onClick={(e) => {
                    e.stopPropagation();
                    toggleFavorite(t.id);
                }} aria-label={isFavorite ? "Remover dos favoritos" : "Adicionar aos favoritos"} title={isFavorite ? "Remover dos favoritos" : "Adicionar aos favoritos"}>
                              <Star className="h-4 w-4 transition-transform group-hover:scale-110" fill={isFavorite ? "currentColor" : "none"}/>
                            </Button>
                            
                            <div className={cn("flex h-6 w-6 items-center justify-center rounded-md transition-all", isSelected
                    ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20"
                    : "bg-muted/50 text-muted-foreground/60 group-hover:bg-muted")}>
                              {isSelected ? (<SquareCheck className="h-4 w-4" strokeWidth={2.5}/>) : (<Square className="h-4 w-4" strokeWidth={1.5}/>)}
                            </div>
                          </div>
                        </div>);
        }))}
                </div>
              </div>

              
              <div className="flex min-h-0 min-w-0 flex-col space-y-3 overflow-y-auto overflow-x-hidden pb-1 pr-1 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-border/40">
                <Card className="overflow-hidden border-border/50 shadow-lg">
                  <div className="h-1.5 w-full bg-gradient-to-r from-primary via-teal-500 to-primary"/>
                  <CardContent className="space-y-4 p-5">
                    <div className="space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground/70">
                        Resumo da seleção
                      </p>
                      {selectedTemplateIds.length ? (<>
                          <div className="flex items-baseline gap-2">
                            <p className="text-3xl font-bold tabular-nums tracking-tight">
                              {selectedTemplateIds.length}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              template{selectedTemplateIds.length > 1 ? "s" : ""} selecionado{selectedTemplateIds.length > 1 ? "s" : ""}
                            </p>
                          </div>
                          <div className="space-y-1.5 pt-2">
                            {selectedTemplates.slice(0, 3).map((t, i) => (<div key={t.id} className="flex items-center gap-2 animate-in fade-in slide-in-from-right" style={{ animationDelay: `${i * 50}ms` }}>
                                <div className="h-1.5 w-1.5 rounded-full bg-primary"/>
                                <p className="truncate text-sm font-medium">{t.name}</p>
                              </div>))}
                            {selectedTemplates.length > 3 ? (<p className="pl-3.5 text-xs text-muted-foreground">
                                +{selectedTemplates.length - 3} outro{selectedTemplates.length - 3 > 1 ? "s" : ""}
                              </p>) : null}
                          </div>
                        </>) : (<div className="flex flex-col items-center gap-3 py-6 text-center">
                          <div className="rounded-full bg-muted/50 p-3">
                            <FileText className="h-5 w-5 text-muted-foreground/60"/>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            Selecione templates à esquerda
                          </p>
                        </div>)}
                    </div>

                    {!canGenerate && !isRecording && (<div className="animate-in fade-in slide-in-from-bottom rounded-lg border border-dashed border-amber-500/30 bg-amber-500/5 p-3.5 text-sm leading-relaxed text-muted-foreground">
                        <div className="flex gap-2">
                          <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-500"/>
                          <div className="space-y-1">
                            <p className="font-medium text-amber-600 dark:text-amber-500">Ação necessária</p>
                            <p className="text-xs">
                              Grave ou envie áudio (mín. 1 min) para gerar documentos.
                            </p>
                          </div>
                        </div>
                      </div>)}

                    {isRecording && (<div className="animate-in fade-in slide-in-from-bottom rounded-lg border border-primary/30 bg-gradient-to-br from-primary/10 to-primary/5 p-3.5 text-sm leading-relaxed">
                        <div className="flex gap-2">
                          <div className="relative mt-0.5 flex h-4 w-4 flex-shrink-0 items-center justify-center">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75"/>
                            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-primary"/>
                          </div>
                          <div className="space-y-1">
                            <p className="font-semibold text-primary">Gravando agora</p>
                            <p className="text-xs text-muted-foreground">
                              O áudio será transcrito automaticamente antes de gerar os documentos.
                            </p>
                          </div>
                        </div>
                      </div>)}

                    {isGenerating && progressMessage && (<div className="animate-in fade-in slide-in-from-bottom flex items-center gap-3 rounded-lg border bg-gradient-to-r from-primary/5 to-teal-500/5 p-3.5 text-sm">
                        <Loader2 className="h-5 w-5 animate-spin text-primary"/>
                        <span className="font-medium">{progressMessage}</span>
                      </div>)}
                  </CardContent>
                </Card>

                <div className="flex items-center justify-between gap-3 rounded-xl border border-border/50 bg-card/50 p-4 backdrop-blur-sm transition-all hover:border-primary/30 hover:shadow-md">
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-sm font-semibold leading-tight">Lembrar escolha</p>
                    <p className="text-xs leading-tight text-muted-foreground/80">
                      Manter seleção para próxima vez
                    </p>
                  </div>
                  <Checkbox checked={rememberChoice} onCheckedChange={(checked) => handleRememberChoiceChange(Boolean(checked))} id="remember-choice" className="h-5 w-5 flex-shrink-0 transition-transform hover:scale-110"/>
                </div>

                <Link href="/settings/templates" target="_blank" rel="noopener noreferrer" className="block w-full">
                  <Button type="button" variant="outline" className="w-full justify-between gap-2 border-dashed border-border/60 bg-muted/20 transition-all hover:border-primary/40 hover:bg-primary/5 hover:shadow-md">
                    <div className="flex items-center gap-2">
                      <Plus className="h-4 w-4 text-primary"/>
                      <span className="font-medium">Crie seu template</span>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 text-muted-foreground/60"/>
                  </Button>
                </Link>
              </div>
            </div>

            <DialogFooter className="mt-6 flex-shrink-0 gap-2 pt-6">
              <Button variant="outline" onClick={() => onOpenChange(false)} className="border-border/50 transition-all hover:border-border hover:shadow-md">
                Cancelar
              </Button>
              {(() => {
            const isButtonDisabled = !selectedTemplateIds.length || isGenerating || (!canGenerate && !isRecording);
            const getBlockedReason = () => {
                if (!selectedTemplateIds.length)
                    return "Selecione pelo menos um template";
                if (!canGenerate && !isRecording) {
                    return "Grave ou envie áudio (mín. 1 min) para gerar documentos";
                }
                return null;
            };
            const blockedReason = getBlockedReason();
            const button = (<Button onClick={handleGenerate} disabled={isButtonDisabled} className={cn("gap-2 font-semibold shadow-lg transition-all", !isButtonDisabled && "hover:scale-[1.02] hover:shadow-xl", selectedTemplateIds.length && (canGenerate || isRecording) && !isGenerating
                    ? "bg-gradient-to-r from-primary to-primary/90 shadow-primary/20 hover:shadow-primary/30"
                    : "")}>
                    {isGenerating ? (<>
                        <Loader2 className="h-4 w-4 animate-spin"/>
                        <span>Gerando...</span>
                      </>) : (<>
                        <Sparkles className="h-4 w-4"/>
                        <span>{selectedTemplateIds.length > 1 ? "Gerar documentos" : "Gerar documento"}</span>
                      </>)}
                  </Button>);
            if (blockedReason) {
                return (<TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span tabIndex={0}>{button}</span>
                        </TooltipTrigger>
                        <TooltipContent side="top" className="max-w-xs text-center">
                          <p>{blockedReason}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>);
            }
            return button;
        })()}
            </DialogFooter>
          </div>
        </DialogContent>
    </Dialog>);
}
function getErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof Error)
        return error.message || fallback;
    if (typeof error === "object" && error !== null && "message" in error) {
        const message = (error as Record<string, unknown>).message;
        if (typeof message === "string" && message.trim())
            return message;
    }
    return fallback;
}
