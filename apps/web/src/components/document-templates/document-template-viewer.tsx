"use client";
import { Copy, Edit, Calendar, User, Hash } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { DocumentTemplate } from "@/types/document-template";
import { MarkdownPreview } from "./markdown-preview";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
interface DocumentTemplateViewerProps {
    template: DocumentTemplate | null;
    open: boolean;
    onClose: () => void;
    onEdit?: () => void;
    onDuplicateAsBase: () => void;
}
export function DocumentTemplateViewer({ template, open, onClose, onEdit, onDuplicateAsBase, }: DocumentTemplateViewerProps) {
    if (!template)
        return null;
    const canEdit = !template.isSystem;
    const getAuthorDisplay = () => {
        if (template.isSystem)
            return "YourBrand";
        return "Você";
    };
    return (<Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-4xl h-[90vh] p-0 gap-0 flex flex-col">
        
        <div className="px-6 pt-6 pb-4 border-b">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <DialogTitle className="text-xl font-semibold truncate mb-2">
                {template.name}
              </DialogTitle>
              {template.description && (<p className="text-sm text-muted-foreground">{template.description}</p>)}
            </div>
          </div>

          
          <div className="flex items-center gap-6 mt-4 text-sm">
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <User className="h-4 w-4"/>
              <span>{getAuthorDisplay()}</span>
            </div>
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Calendar className="h-4 w-4"/>
              <span>
                {format(new Date(template.createdAt), "dd/MM/yyyy", { locale: ptBR })}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Hash className="h-4 w-4"/>
              <span>{template.usageCount} usos</span>
            </div>
          </div>
        </div>

        
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-foreground">Visualização do Template</h3>
            <div className="rounded-lg border bg-muted/30 p-4">
              <MarkdownPreview markdown={template.prompt}/>
            </div>
          </div>
        </div>

        
        <div className="px-6 py-4 border-t bg-muted/10">
          <div className="flex items-center justify-end gap-2">
            <Button variant="outline" onClick={onDuplicateAsBase} className="gap-2">
              <Copy className="h-4 w-4"/>
              Criar modelo baseado neste
            </Button>
            {canEdit && onEdit && (<Button onClick={onEdit} className="gap-2">
                <Edit className="h-4 w-4"/>
                Editar
              </Button>)}
            <Button variant="ghost" onClick={onClose}>
              Fechar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>);
}
