"use client";
import { useEffect, useState } from "react";
import { Eye, Code, Loader2, Save, Sparkles, Wand2, PenLine, RefreshCw, Send, Pencil } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { DocumentTemplate, CreateTemplateDto, UpdateTemplateDto } from "@/types/document-template";
import { MarkdownPreview } from "./markdown-preview";
import { toast } from "sonner";
import { documentTemplatesApi } from "@/lib/api-services/document-templates";
interface DocumentTemplateModalProps {
    mode: "create" | "edit";
    template?: DocumentTemplate | null;
    open: boolean;
    onClose: () => void;
    onSave: (data: CreateTemplateDto | UpdateTemplateDto) => Promise<void>;
}
type CreationMode = "manual" | "ai";
export function DocumentTemplateModal({ mode, template, open, onClose, onSave, }: DocumentTemplateModalProps) {
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [prompt, setPrompt] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const [previewTab, setPreviewTab] = useState<"preview" | "editor">("preview");
    const [creationMode, setCreationMode] = useState<CreationMode>("manual");
    const [isEditingName, setIsEditingName] = useState(false);
    const [aiDescription, setAiDescription] = useState("");
    const [isGenerating, setIsGenerating] = useState(false);
    const [isFormatting, setIsFormatting] = useState(false);
    const [hasGenerated, setHasGenerated] = useState(false);
    const [refineInstruction, setRefineInstruction] = useState("");
    const [isRefining, setIsRefining] = useState(false);
    useEffect(() => {
        if (template) {
            if (mode === "edit") {
                setName(template.name);
            }
            else {
                setName(`Cópia de ${template.name}`);
            }
            setDescription(template.description || "");
            setPrompt(template.prompt);
        }
        else {
            setName("Novo template");
            setDescription("");
            setPrompt("");
        }
        setPreviewTab("preview");
        setCreationMode("manual");
        setAiDescription("");
        setHasGenerated(false);
        setRefineInstruction("");
        setIsEditingName(false);
    }, [template, open, mode]);
    const handleSave = async () => {
        if (!name.trim()) {
            toast.error("Nome é obrigatório");
            return;
        }
        if (!prompt.trim() || prompt.trim().length < 10) {
            toast.error("Conteúdo deve ter pelo menos 10 caracteres");
            return;
        }
        setIsSaving(true);
        try {
            await onSave({
                name: name.trim(),
                description: description.trim() || undefined,
                prompt: prompt.trim(),
            });
            onClose();
        }
        catch (error) {
            console.error("Erro ao salvar template:", error);
        }
        finally {
            setIsSaving(false);
        }
    };
    const handleGenerateWithAI = async () => {
        if (!aiDescription.trim() || aiDescription.trim().length < 10) {
            toast.error("A descrição deve ter pelo menos 10 caracteres");
            return;
        }
        setIsGenerating(true);
        try {
            const response = await documentTemplatesApi.generateWithAI(aiDescription.trim());
            setName(response.name);
            setPrompt(response.prompt);
            setHasGenerated(true);
            toast.success("Template gerado com sucesso!");
        }
        catch (error: any) {
            console.error("Erro ao gerar template:", error);
            toast.error(error?.message || "Erro ao gerar template com IA");
        }
        finally {
            setIsGenerating(false);
        }
    };
    const handleFormatWithAI = async () => {
        if (!prompt.trim() || prompt.trim().length < 10) {
            toast.error("O conteúdo deve ter pelo menos 10 caracteres para formatar");
            return;
        }
        setIsFormatting(true);
        try {
            const response = await documentTemplatesApi.formatWithAI(prompt.trim());
            setPrompt(response.content);
            toast.success("Template formatado com sucesso!");
        }
        catch (error: any) {
            console.error("Erro ao formatar template:", error);
            toast.error(error?.message || "Erro ao formatar template com IA");
        }
        finally {
            setIsFormatting(false);
        }
    };
    const handleRefineWithAI = async () => {
        if (!refineInstruction.trim() || refineInstruction.trim().length < 5) {
            toast.error("A instrução deve ter pelo menos 5 caracteres");
            return;
        }
        if (!name.trim() || !prompt.trim()) {
            toast.error("Nome e conteúdo são necessários para refinar");
            return;
        }
        setIsRefining(true);
        try {
            const response = await documentTemplatesApi.refineWithAI(name.trim(), prompt.trim(), refineInstruction.trim());
            setName(response.name);
            setPrompt(response.prompt);
            setRefineInstruction("");
            toast.success("Template refinado com sucesso!");
        }
        catch (error: any) {
            console.error("Erro ao refinar template:", error);
            toast.error(error?.message || "Erro ao refinar template com IA");
        }
        finally {
            setIsRefining(false);
        }
    };
    const handleCreationModeChange = (newMode: CreationMode) => {
        if (creationMode === "ai" && hasGenerated && newMode === "manual") {
        }
        setCreationMode(newMode);
    };
    const isAiMode = creationMode === "ai";
    const showEditor = mode === "edit" || (mode === "create" && (!isAiMode || hasGenerated));
    return (<Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-6xl h-[90vh] p-0 gap-0 flex flex-col">
        
        <div className="px-6 pt-6 pb-4 border-b">
          {isEditingName ? (<Input value={name} onChange={(e) => setName(e.target.value)} onBlur={() => setIsEditingName(false)} onKeyDown={(e) => {
                if (e.key === "Enter") {
                    setIsEditingName(false);
                }
            }} autoFocus className="text-xl font-semibold h-auto py-1 px-2 max-w-md" maxLength={120}/>) : (<div className="flex items-center gap-2 cursor-pointer group" onClick={() => setIsEditingName(true)}>
              <DialogTitle className="text-xl font-semibold group-hover:text-primary transition-colors">
                {name || "Novo template"}
              </DialogTitle>
              <Pencil className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors"/>
            </div>)}
          <p className="text-sm text-muted-foreground mt-1">
            {isEditingName
            ? "Pressione Enter ou clique fora para confirmar"
            : "Clique para editar o nome"}
          </p>
          
          
          {mode === "create" && (<div className="mt-4">
              <Tabs value={creationMode} onValueChange={(v) => handleCreationModeChange(v as CreationMode)}>
                <TabsList className="grid w-full max-w-md grid-cols-2">
                  <TabsTrigger value="manual" className="gap-2">
                    <PenLine className="h-4 w-4"/>
                    Manual
                  </TabsTrigger>
                  <TabsTrigger value="ai" className="gap-2">
                    <Sparkles className="h-4 w-4"/>
                    Criar com IA
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>)}
        </div>

        
        <div className="flex-1 overflow-hidden flex">
          
          <div className="w-1/2 border-r flex flex-col">
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
              
              {mode === "create" && isAiMode && !hasGenerated && (<div className="space-y-4">
                  
                  <div className="rounded-lg bg-muted/50 p-4 space-y-3">
                    <div className="flex items-center gap-2 text-sm font-medium">
                      <Sparkles className="h-4 w-4 text-primary"/>
                      Como usar a criação com IA
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Descreva o template que você deseja criar. Inclua informações como:
                    </p>
                    <ul className="text-sm text-muted-foreground space-y-1 ml-4 list-disc">
                      <li>Tipo de documento (ex: atestado, receita, anamnese)</li>
                      <li>Seções que devem estar presentes</li>
                      <li>Informações específicas que o template deve capturar</li>
                      <li>Formato desejado (narrativo, listas, tabelas)</li>
                    </ul>
                    <div className="pt-2 border-t">
                      <p className="text-xs text-muted-foreground italic">
                        Exemplo: "Quero um template de anamnese cardiológica com seções para 
                        queixa principal, história da doença atual, antecedentes pessoais 
                        e familiares, hábitos de vida, e espaço para exame físico cardiovascular"
                      </p>
                    </div>
                  </div>

                  
                  <div className="space-y-2">
                    <Label htmlFor="aiDescription" className="text-sm font-semibold">
                      Descreva o template desejado
                    </Label>
                    <Textarea id="aiDescription" value={aiDescription} onChange={(e) => setAiDescription(e.target.value)} placeholder="Descreva detalhadamente o template que você precisa..." className="min-h-[200px] resize-none" disabled={isGenerating}/>
                    <p className="text-xs text-muted-foreground">
                      {aiDescription.length} caracteres (mínimo 10)
                    </p>
                  </div>

                  
                  <Button onClick={handleGenerateWithAI} disabled={isGenerating || aiDescription.trim().length < 10} className="w-full gap-2" size="lg">
                    {isGenerating ? (<>
                        <Loader2 className="h-4 w-4 animate-spin"/>
                        Gerando template...
                      </>) : (<>
                        <Sparkles className="h-4 w-4"/>
                        Gerar Template com IA
                      </>)}
                  </Button>
                </div>)}

              
              {showEditor && (<>
                  
                  <div className="space-y-2">
                    <Label htmlFor="description" className="text-sm font-semibold">
                      Descrição
                    </Label>
                    <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Breve descrição sobre o uso deste template" maxLength={120} rows={2} className="resize-none"/>
                    <p className="text-xs text-muted-foreground">
                      {description.length}/120 caracteres
                    </p>
                  </div>

                  
                  <div className="flex-1 flex flex-col space-y-2 min-h-0">
                    <Label htmlFor="prompt" className="text-sm font-semibold">
                      Conteúdo do Template <span className="text-destructive">*</span>
                    </Label>
                    <Textarea id="prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Digite o conteúdo do documento...&#10;&#10;Dica: você pode usar títulos, negrito e listas." className="flex-1 font-mono text-sm resize-none min-h-[200px]"/>
                    <p className="text-xs text-muted-foreground">
                      Aceita formatação de texto (títulos, negrito e listas).
                    </p>
                  </div>

                  
                  {prompt.trim().length >= 10 && (<div className="space-y-3 pt-3 border-t">
                      <div className="flex items-center gap-2 text-sm font-medium">
                        <RefreshCw className="h-4 w-4 text-primary"/>
                        Refinar com IA
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Descreva as alterações que você deseja fazer no template. A IA irá ajustar o conteúdo mantendo a estrutura base.
                      </p>
                      <div className="flex gap-2">
                        <Textarea value={refineInstruction} onChange={(e) => setRefineInstruction(e.target.value)} placeholder="Ex: Adicione uma seção para alergias medicamentosas..." className="flex-1 min-h-[60px] max-h-[100px] resize-none text-sm" disabled={isRefining || isFormatting || isSaving}/>
                        <Button onClick={handleRefineWithAI} disabled={isRefining || isFormatting || isSaving || refineInstruction.trim().length < 5} size="icon" className="h-[60px] w-[60px] shrink-0">
                          {isRefining ? (<Loader2 className="h-4 w-4 animate-spin"/>) : (<Send className="h-4 w-4"/>)}
                        </Button>
                      </div>
                    </div>)}
                </>)}
            </div>
          </div>

          
          <div className="w-1/2 flex flex-col">
            <div className="px-6 py-4 border-b bg-muted/5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Preview</h3>
                <Tabs value={previewTab} onValueChange={(v) => setPreviewTab(v as any)}>
                  <TabsList className="h-8">
                    <TabsTrigger value="preview" className="text-xs gap-1.5 px-3">
                      <Eye className="h-3.5 w-3.5"/>
                      Visualização
                    </TabsTrigger>
                    <TabsTrigger value="editor" className="text-xs gap-1.5 px-3">
                      <Code className="h-3.5 w-3.5"/>
                      Código
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4">
              <div className="rounded-lg border bg-muted/30 p-4 min-h-full">
                {previewTab === "preview" ? (prompt ? (<MarkdownPreview markdown={prompt}/>) : (<p className="text-sm text-muted-foreground italic">
                      {isAiMode && !hasGenerated
                ? "Descreva o template e clique em 'Gerar' para visualizar..."
                : "Digite o conteúdo para ver a visualização renderizada..."}
                    </p>)) : (<pre className="text-xs font-mono whitespace-pre-wrap break-words text-muted-foreground">
                    {prompt || (isAiMode && !hasGenerated
                ? "Aguardando geração do template..."
                : "Digite o conteúdo para visualizar...")}
                  </pre>)}
              </div>
            </div>
          </div>
        </div>

        
        <div className="px-6 py-4 border-t bg-muted/10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <p className="text-xs text-muted-foreground">
                <span className="text-destructive">*</span> Campos obrigatórios
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" onClick={onClose} disabled={isSaving || isGenerating || isFormatting || isRefining}>
                Cancelar
              </Button>
              
              
              {showEditor && prompt.trim().length >= 10 && (<Button variant="outline" onClick={handleFormatWithAI} disabled={isSaving || isGenerating || isFormatting || isRefining} className="gap-2">
                  {isFormatting ? (<>
                      <Loader2 className="h-4 w-4 animate-spin"/>
                      Formatando...
                    </>) : (<>
                      <Wand2 className="h-4 w-4"/>
                      Formatar com IA
                    </>)}
                </Button>)}
              
              
              {showEditor && (<Button onClick={handleSave} disabled={isSaving || isGenerating || isFormatting || isRefining} className="gap-2">
                  {isSaving ? (<>
                      <Loader2 className="h-4 w-4 animate-spin"/>
                      Salvando...
                    </>) : (<>
                      <Save className="h-4 w-4"/>
                      {mode === "create" ? "Criar Template" : "Salvar Alterações"}
                    </>)}
                </Button>)}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>);
}
