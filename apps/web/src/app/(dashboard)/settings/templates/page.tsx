"use client";
import { useState, useEffect } from "react";
import { FileText, Plus, Search, MoreVertical, Eye, Edit, Copy, Trash2, Loader2, ChevronDown, ChevronLeft, ChevronRight, User, Hash, } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, } from "@/components/ui/tooltip";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, } from "@/components/ui/alert-dialog";
import { PageContentCardBody, PageContentCardFooter, PageContentCardHeader, } from "@/components/layout/PageContentCard";
import { documentTemplatesApi } from "@/lib/api-services/document-templates";
import { useBilling } from "@/contexts/billing-context";
import { toast } from "sonner";
import type { DocumentTemplate } from "@/types/document-template";
import { DocumentTemplateViewer } from "@/components/document-templates/document-template-viewer";
import { DocumentTemplateModal } from "@/components/document-templates/document-template-modal";
export default function TemplatesPage() {
    const { isTrialPhase1, showCheckoutModal } = useBilling();
    const [templates, setTemplates] = useState<DocumentTemplate[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [orderBy, setOrderBy] = useState<"name" | "usage" | "author">("name");
    const [selectedTemplate, setSelectedTemplate] = useState<DocumentTemplate | null>(null);
    const [viewerOpen, setViewerOpen] = useState(false);
    const [editorOpen, setEditorOpen] = useState(false);
    const [editorMode, setEditorMode] = useState<"create" | "edit">("create");
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [templateToDelete, setTemplateToDelete] = useState<DocumentTemplate | null>(null);
    const [pagination, setPagination] = useState({
        page: 1,
        pageSize: 25,
    });
    useEffect(() => {
        loadTemplates();
    }, []);
    const loadTemplates = async () => {
        setIsLoading(true);
        try {
            const response = await documentTemplatesApi.list({
                type: "all",
                status: "all",
            });
            setTemplates(response);
        }
        catch (error) {
            console.error("Erro ao carregar templates:", error);
            toast.error("Erro ao carregar templates");
            setTemplates([]);
        }
        finally {
            setIsLoading(false);
        }
    };
    const getAuthorDisplay = (template: DocumentTemplate) => {
        if (template.isSystem)
            return "YourBrand";
        return "Você";
    };
    const canEdit = (template: DocumentTemplate) => {
        return !template.isSystem;
    };
    const truncateDescription = (text: string | null | undefined, maxLength: number = 120) => {
        if (!text)
            return "";
        if (text.length <= maxLength)
            return text;
        return text.slice(0, maxLength) + "...";
    };
    const shouldShowTooltip = (text: string | null | undefined, maxLength: number = 120) => {
        return text && text.length > maxLength;
    };
    const filteredTemplates = templates.filter((template) => {
        const matchesSearch = searchQuery.trim() === "" ||
            template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            template.description?.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesSearch;
    });
    const sortedTemplates = [...filteredTemplates].sort((a, b) => {
        if (orderBy === "name") {
            return a.name.localeCompare(b.name);
        }
        else if (orderBy === "usage") {
            return b.usageCount - a.usageCount;
        }
        else if (orderBy === "author") {
            const authorA = getAuthorDisplay(a);
            const authorB = getAuthorDisplay(b);
            return authorA.localeCompare(authorB);
        }
        return 0;
    });
    const totalFiltered = sortedTemplates.length;
    const totalPages = Math.ceil(totalFiltered / pagination.pageSize);
    const startIndex = (pagination.page - 1) * pagination.pageSize;
    const endIndex = startIndex + pagination.pageSize;
    const paginatedTemplates = sortedTemplates.slice(startIndex, endIndex);
    const handleSearchChange = (value: string) => {
        setSearchQuery(value);
        setPagination((prev) => ({ ...prev, page: 1 }));
    };
    const handleOrderChange = (value: string) => {
        setOrderBy(value as "name" | "usage" | "author");
        setPagination((prev) => ({ ...prev, page: 1 }));
    };
    const handlePageSizeChange = (value: string) => {
        setPagination((prev) => ({ ...prev, page: 1, pageSize: Number(value) }));
    };
    const handlePageChange = (direction: "next" | "prev") => {
        setPagination((prev) => {
            const nextPage = direction === "next" ? prev.page + 1 : prev.page - 1;
            const clampedPage = Math.min(Math.max(nextPage, 1), totalPages || 1);
            return { ...prev, page: clampedPage };
        });
    };
    const handleView = (template: DocumentTemplate) => {
        setSelectedTemplate(template);
        setViewerOpen(true);
    };
    const handleCreateNew = () => {
        if (isTrialPhase1) {
            showCheckoutModal();
            return;
        }
        setSelectedTemplate(null);
        setEditorMode("create");
        setEditorOpen(true);
    };
    const handleEdit = (template: DocumentTemplate) => {
        setSelectedTemplate(template);
        setEditorMode("edit");
        setEditorOpen(true);
        setViewerOpen(false);
    };
    const handleDuplicateAsBase = (template: DocumentTemplate) => {
        if (isTrialPhase1) {
            showCheckoutModal();
            return;
        }
        setSelectedTemplate(template);
        setEditorMode("create");
        setEditorOpen(true);
        setViewerOpen(false);
    };
    const confirmDelete = (template: DocumentTemplate) => {
        setTemplateToDelete(template);
        setDeleteDialogOpen(true);
    };
    const handleDelete = async () => {
        if (!templateToDelete)
            return;
        try {
            await documentTemplatesApi.delete(templateToDelete.id);
            toast.success("Template deletado com sucesso");
            setDeleteDialogOpen(false);
            setTemplateToDelete(null);
            loadTemplates();
        }
        catch (error) {
            console.error("Erro ao deletar template:", error);
            toast.error("Erro ao deletar template");
        }
    };
    const handleSave = async (data: any) => {
        try {
            if (editorMode === "create") {
                await documentTemplatesApi.create(data);
                toast.success("Template criado com sucesso");
            }
            else if (selectedTemplate) {
                await documentTemplatesApi.update(selectedTemplate.id, data);
                toast.success("Template atualizado com sucesso");
            }
            loadTemplates();
        }
        catch (error) {
            console.error("Erro ao salvar template:", error);
            toast.error("Erro ao salvar template");
            throw error;
        }
    };
    return (<>
      
      <PageContentCardHeader>
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold leading-tight">Templates de Documentos</h1>
          <p className="truncate text-sm text-muted-foreground">{totalFiltered} no total</p>
        </div>
      </PageContentCardHeader>

      
      <PageContentCardBody>
        <div className="h-full overflow-y-auto">
          
          <div className="sticky top-0 z-10 border-b bg-card/95 backdrop-blur">
            <div className="mx-auto w-full max-w-[780px] px-4 py-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="relative w-80">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"/>
                    <Input placeholder="Buscar templates..." value={searchQuery} onChange={(e) => handleSearchChange(e.target.value)} className="pl-9"/>
                  </div>
                  <Select value={orderBy} onValueChange={handleOrderChange}>
                    <SelectTrigger className="w-[160px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="name">Por nome</SelectItem>
                      <SelectItem value="usage">Mais utilizados</SelectItem>
                      <SelectItem value="author">Por autor</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button className="gap-2">
                      <Plus className="h-4 w-4"/>
                      Novo Template
                      <ChevronDown className="h-4 w-4"/>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuItem onClick={handleCreateNew}>
                      <FileText className="mr-2 h-4 w-4"/>
                      Criar em branco
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuSub>
                      <DropdownMenuSubTrigger>
                        <Copy className="mr-2 h-4 w-4"/>
                        Baseado em...
                      </DropdownMenuSubTrigger>
                      <DropdownMenuSubContent className="w-64">
                        {templates.slice(0, 10).map((t) => (<DropdownMenuItem key={t.id} onClick={() => handleDuplicateAsBase(t)}>
                            {t.name}
                          </DropdownMenuItem>))}
                      </DropdownMenuSubContent>
                    </DropdownMenuSub>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </div>

          
          <div className="mx-auto w-full max-w-[780px] px-4 py-4">
            {isLoading ? (<div className="flex items-center justify-center py-16">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground"/>
              </div>) : paginatedTemplates.length === 0 ? (<div className="flex flex-col items-center justify-center py-16 text-center">
                <FileText className="mb-4 h-12 w-12 text-muted-foreground"/>
                <h3 className="text-lg font-medium">Nenhum template encontrado</h3>
                <p className="text-muted-foreground">
                  {searchQuery
                ? "Tente ajustar a busca"
                : "Crie seu primeiro template"}
                </p>
              </div>) : (<TooltipProvider>
                <div className="space-y-3">
                  {paginatedTemplates.map((template) => (<Card key={template.id} className="cursor-pointer rounded-xl border bg-card shadow-sm transition-colors hover:bg-muted/30" onClick={() => handleView(template)}>
                      <div className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <h3 className="truncate text-base font-semibold mb-1">
                              {template.name}
                            </h3>
                            
                            {template.description ? (shouldShowTooltip(template.description) ? (<Tooltip>
                                  <TooltipTrigger asChild>
                                    <p className="text-sm text-muted-foreground cursor-help">
                                      {truncateDescription(template.description)}
                                    </p>
                                  </TooltipTrigger>
                                  <TooltipContent className="max-w-md">
                                    {template.description}
                                  </TooltipContent>
                                </Tooltip>) : (<p className="text-sm text-muted-foreground">
                                  {template.description}
                                </p>)) : (<p className="text-sm text-muted-foreground italic">
                                Sem descrição
                              </p>)}

                            <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <div className="flex items-center gap-1.5 cursor-help">
                                    <User className="h-4 w-4"/>
                                    <span>{getAuthorDisplay(template)}</span>
                                  </div>
                                </TooltipTrigger>
                                <TooltipContent>
                                  Autor do template
                                </TooltipContent>
                              </Tooltip>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <div className="flex items-center gap-1.5 cursor-help">
                                    <Hash className="h-4 w-4"/>
                                    <span>{template.usageCount} usos</span>
                                  </div>
                                </TooltipTrigger>
                                <TooltipContent>
                                  Quantidade de vezes que este template foi utilizado
                                </TooltipContent>
                              </Tooltip>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                                <Button variant="ghost" size="icon">
                                  <MoreVertical className="h-4 w-4"/>
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuLabel>Ações</DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={(e) => {
                    e.stopPropagation();
                    handleView(template);
                }}>
                                  <Eye className="mr-2 h-4 w-4"/>
                                  Ver
                                </DropdownMenuItem>
                                {canEdit(template) && (<DropdownMenuItem onClick={(e) => {
                        e.stopPropagation();
                        handleEdit(template);
                    }}>
                                    <Edit className="mr-2 h-4 w-4"/>
                                    Editar
                                  </DropdownMenuItem>)}
                                <DropdownMenuItem onClick={(e) => {
                    e.stopPropagation();
                    handleDuplicateAsBase(template);
                }}>
                                  <Copy className="mr-2 h-4 w-4"/>
                                  Criar modelo baseado neste
                                </DropdownMenuItem>
                                {canEdit(template) && (<>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onClick={(e) => {
                        e.stopPropagation();
                        confirmDelete(template);
                    }} className="text-destructive">
                                      <Trash2 className="mr-2 h-4 w-4"/>
                                      Deletar
                                    </DropdownMenuItem>
                                  </>)}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>
                      </div>
                    </Card>))}
                </div>
              </TooltipProvider>)}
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
                {["10", "15", "25", "50", "100"].map((size) => (<SelectItem key={size} value={size}>
                    {size}
                  </SelectItem>))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <p className="text-sm text-muted-foreground">
              Página <span className="tabular-nums">{pagination.page}</span> de{" "}
              <span className="tabular-nums">{Math.max(1, totalPages)}</span> •{" "}
              <span className="tabular-nums">{totalFiltered}</span> templates
            </p>

            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" disabled={pagination.page === 1} onClick={() => handlePageChange("prev")} aria-label="Página anterior">
                <ChevronLeft className="h-4 w-4"/>
              </Button>
              <div className="min-w-[32px] text-center text-sm tabular-nums">{pagination.page}</div>
              <Button variant="outline" size="icon" disabled={pagination.page === totalPages || totalPages === 0} onClick={() => handlePageChange("next")} aria-label="Próxima página">
                <ChevronRight className="h-4 w-4"/>
              </Button>
            </div>
          </div>
        </div>
      </PageContentCardFooter>

      
      <DocumentTemplateViewer template={selectedTemplate} open={viewerOpen} onClose={() => setViewerOpen(false)} onEdit={selectedTemplate && canEdit(selectedTemplate) ? () => handleEdit(selectedTemplate) : undefined} onDuplicateAsBase={() => selectedTemplate && handleDuplicateAsBase(selectedTemplate)}/>

      
      <DocumentTemplateModal mode={editorMode} template={selectedTemplate} open={editorOpen} onClose={() => setEditorOpen(false)} onSave={handleSave}/>

      
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Tem certeza?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. O template &quot;{templateToDelete?.name}&quot; será
              permanentemente deletado.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
              Deletar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>);
}
