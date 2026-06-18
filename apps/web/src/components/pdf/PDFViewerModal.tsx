"use client";
import { useCallback, useEffect, useState } from "react";
import { Download, Loader2, Minus, Plus, Printer, RotateCcw, X, } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, } from "@/components/ui/dialog";
import { revokeBlobUrl } from "@/lib/documents/generatePdf";
export interface PDFViewerModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    pdfUrl: string | null;
    title?: string;
    onClose?: () => void;
}
export function PDFViewerModal(props: PDFViewerModalProps) {
    const { open, onOpenChange, pdfUrl, title = "Documento", onClose } = props;
    const [zoom, setZoom] = useState(100);
    const [isLoading, setIsLoading] = useState(true);
    useEffect(() => {
        if (open) {
            setZoom(100);
            setIsLoading(true);
        }
    }, [open]);
    const handleClose = useCallback(() => {
        if (pdfUrl) {
            revokeBlobUrl(pdfUrl);
        }
        onClose?.();
        onOpenChange(false);
    }, [pdfUrl, onClose, onOpenChange]);
    const handleZoomIn = () => {
        setZoom((prev) => Math.min(prev + 25, 200));
    };
    const handleZoomOut = () => {
        setZoom((prev) => Math.max(prev - 25, 50));
    };
    const handleResetZoom = () => {
        setZoom(100);
    };
    const handleDownload = () => {
        if (!pdfUrl)
            return;
        const a = document.createElement("a");
        a.href = pdfUrl;
        a.download = `${title.replace(/[^a-zA-Z0-9]/g, "_")}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    };
    const handlePrint = () => {
        if (!pdfUrl)
            return;
        const printWindow = window.open(pdfUrl, "_blank");
        if (printWindow) {
            printWindow.addEventListener("load", () => {
                printWindow.print();
            });
        }
    };
    const handleIframeLoad = () => {
        setIsLoading(false);
    };
    if (!pdfUrl)
        return null;
    return (<Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-6xl h-[90vh] flex flex-col p-0 gap-0 overflow-hidden bg-zinc-900 border-zinc-800">
        
        <DialogTitle className="sr-only">{title}</DialogTitle>
        
        
        <header className="flex items-center justify-between px-4 py-2 bg-zinc-900 border-b border-zinc-800 flex-shrink-0">
          
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded bg-zinc-800 flex items-center justify-center">
                <svg viewBox="0 0 24 24" className="w-5 h-5 text-zinc-400" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 6h16M4 12h16M4 18h16"/>
                </svg>
              </div>
              <span className="text-zinc-300 text-sm font-medium truncate max-w-[200px]">
                {title}
              </span>
            </div>
          </div>

          
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" onClick={handleZoomOut} disabled={zoom <= 50} className="h-8 w-8 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800">
              <Minus className="h-4 w-4"/>
            </Button>
            <div className="flex items-center gap-1 px-2 py-1 bg-zinc-800 rounded text-zinc-300 text-sm min-w-[60px] justify-center">
              {zoom}%
            </div>
            <Button variant="ghost" size="icon" onClick={handleZoomIn} disabled={zoom >= 200} className="h-8 w-8 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800">
              <Plus className="h-4 w-4"/>
            </Button>
            <div className="w-px h-5 bg-zinc-700 mx-1"/>
            <Button variant="ghost" size="icon" onClick={handleResetZoom} className="h-8 w-8 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800">
              <RotateCcw className="h-4 w-4"/>
            </Button>
          </div>

          
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" onClick={handleDownload} className="h-8 w-8 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800" title="Baixar PDF">
              <Download className="h-4 w-4"/>
            </Button>
            <Button variant="ghost" size="icon" onClick={handlePrint} className="h-8 w-8 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800" title="Imprimir">
              <Printer className="h-4 w-4"/>
            </Button>
            <div className="w-px h-5 bg-zinc-700 mx-1"/>
            <Button variant="ghost" size="icon" onClick={handleClose} className="h-8 w-8 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800">
              <X className="h-4 w-4"/>
            </Button>
          </div>
        </header>

        
        <div className="flex-1 flex overflow-hidden">
          
          <main className="flex-1 overflow-auto bg-zinc-800 relative">
            {isLoading && (<div className="absolute inset-0 flex items-center justify-center bg-zinc-800 z-10">
                <div className="text-center">
                  <Loader2 className="h-10 w-10 animate-spin text-teal-500 mx-auto mb-3"/>
                  <p className="text-zinc-400 text-sm">Carregando documento...</p>
                </div>
              </div>)}
            <div className="flex justify-center p-6 min-h-full" style={{
            transform: `scale(${zoom / 100})`,
            transformOrigin: "top center",
        }}>
              <iframe src={`${pdfUrl}#toolbar=0&navpanes=0`} className="bg-white shadow-2xl rounded" style={{
            width: "210mm",
            height: "297mm",
            border: "none",
        }} onLoad={handleIframeLoad} title={title}/>
            </div>
          </main>
        </div>

        
        <footer className="flex items-center justify-between px-4 py-3 bg-zinc-900 border-t border-zinc-800 flex-shrink-0">
          <p className="text-zinc-500 text-sm">
            Se o preview não aparecer,{" "}
            <a href={pdfUrl} target="_blank" rel="noopener noreferrer" className="text-teal-500 hover:text-teal-400 underline">
              clique aqui para abrir em nova aba
            </a>
          </p>
          <Button onClick={handleDownload} className="gap-2 bg-violet-600 hover:bg-violet-700 text-white">
            <Download className="h-4 w-4"/>
            Baixar PDF
          </Button>
        </footer>
      </DialogContent>
    </Dialog>);
}
export default PDFViewerModal;
