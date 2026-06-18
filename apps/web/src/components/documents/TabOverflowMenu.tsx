"use client";
import { Plus } from "lucide-react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { AlertIndicator } from "@/components/documents/AlertIndicator";
import { Popover, PopoverContent, PopoverTrigger, } from "@/components/ui/popover";
import type { AlertLevel } from "@/hooks/use-document-alerts";
export interface OverflowDocument {
    id: string;
    title: string;
    isLoading?: boolean;
    alertLevel: AlertLevel | null;
    isUnread: boolean;
}
interface TabOverflowMenuProps {
    documents: OverflowDocument[];
    onSelectDocument: (id: string) => void;
    onCreateBlankDocument: () => void;
}
export function TabOverflowMenu({ documents, onSelectDocument, onCreateBlankDocument, }: TabOverflowMenuProps) {
    return (<Popover>
      <PopoverTrigger asChild>
        <button className="relative ml-1 inline-flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground" title="Mais documentos">
          <Plus className="h-4 w-4"/>
          <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
            {documents.length}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-56 p-1.5">
        <div className="px-2 py-1.5">
          <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Documentos ocultos
          </span>
        </div>
        {documents.map((doc) => (<button key={doc.id} onClick={() => onSelectDocument(doc.id)} className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-accent">
            {doc.isLoading && (<Loader2 className="h-3 w-3 flex-shrink-0 animate-spin text-muted-foreground"/>)}
            <span className="truncate">{doc.title || "Documento"}</span>
            {doc.alertLevel && (<AlertIndicator level={doc.alertLevel} className="ml-auto"/>)}
            {doc.isUnread && !doc.alertLevel && (<span className="ml-auto h-2 w-2 flex-shrink-0 rounded-full bg-emerald-500"/>)}
          </button>))}
        <div className="my-1 border-t"/>
        <button onClick={onCreateBlankDocument} className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm font-medium text-primary transition-colors hover:bg-accent">
          <Plus className="h-3.5 w-3.5"/>
          Documento em branco
        </button>
      </PopoverContent>
    </Popover>);
}
