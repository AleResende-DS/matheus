"use client";
import { useEffect, useMemo, useState } from "react";
import { Check, FileText, Loader2, Printer, RotateCcw, Search, SquareCheck, } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/auth-context";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { generatePdf, createBlobUrl, type PaperSize, type DocumentToPrint } from "@/lib/documents/generatePdf";
import { PDFViewerModal } from "@/components/pdf/PDFViewerModal";
import { PrePrintModal } from "./PrePrintModal";
import { DoctorProfileModal, getDoctorMissingFields } from "./DoctorProfileModal";
import { generateStructuredPdf, type DoctorInfo, type PatientInfo } from "@/lib/documents/generateStructuredPdf";
import type { BatchDocument } from "@yourbrand/shared";
type DocumentItem = {
    id: string;
    title: string;
    markdown?: string | null;
    structuredData?: any;
    type?: string;
    createdAt?: string;
    isLoading?: boolean;
    realId?: string;
};
export function PrintDocumentsModal(props: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    documents: DocumentItem[];
    doctorName?: string;
    doctorCrm?: string;
    doctorInfo?: {
        name: string;
        crm?: string;
        rqe?: string;
        specialty?: string;
        subSpecialty?: string;
        clinicName?: string;
        address?: string;
        addressNumber?: string;
        neighborhood?: string;
        city?: string;
        state?: string;
        phone?: string;
    };
    patient?: {
        id: string;
        name: string;
        cpf?: string | null;
        birthDate?: string | null;
        street?: string | null;
        number?: string | null;
        neighborhood?: string | null;
        city?: string | null;
        state?: string | null;
        medicalData?: any;
    } | null;
    consultationId?: string;
}) {
    const { open, onOpenChange, documents, doctorName, doctorCrm } = props;
    const { user } = useAuth();
    const printableDocs = useMemo(() => documents.filter((d) => !d.isLoading), [documents]);
    const [search, setSearch] = useState("");
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [isGenerating, setIsGenerating] = useState(false);
    const [loadedDocs, setLoadedDocs] = useState<Map<string, DocumentItem>>(new Map());
    const [paperSize, setPaperSize] = useState<PaperSize>("A5");
    const [pdfUrl, setPdfUrl] = useState<string | null>(null);
    const [showPdfViewer, setShowPdfViewer] = useState(false);
    const [showPrePrint, setShowPrePrint] = useState(false);
    const [selectedStructuredDocs, setSelectedStructuredDocs] = useState<BatchDocument[]>([]);
    const [showDoctorProfile, setShowDoctorProfile] = useState(false);
    const effectiveDoctorName = doctorName || user?.name || "";
    const effectiveDoctorCrm = doctorCrm || user?.crm || "";
    useEffect(() => {
        if (!open)
            return;
        setSelectedIds(printableDocs.map((d) => d.id));
        setSearch("");
        setLoadedDocs(new Map());
        setPdfUrl(null);
        setShowPdfViewer(false);
    }, [open, printableDocs]);
    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q)
            return printableDocs;
        return printableDocs.filter((d) => (d.title || "").toLowerCase().includes(q));
    }, [printableDocs, search]);
    const toggleSelected = (id: string) => {
        setSelectedIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
    };
    const selectAll = () => {
        setSelectedIds(printableDocs.map((d) => d.id));
    };
    const clearSelection = () => {
        setSelectedIds([]);
    };
    const loadFullDocument = async (id: string): Promise<DocumentItem | null> => {
        if (loadedDocs.has(id))
            return loadedDocs.get(id) || null;
        const local = printableDocs.find((d) => d.id === id);
        if (local?.markdown != null) {
            setLoadedDocs((prev) => new Map(prev).set(id, local));
            return local;
        }
        try {
            const docIdToFetch = local?.realId || id;
            const full = await api.getDocument(docIdToFetch);
            const doc = full as DocumentItem;
            setLoadedDocs((prev) => new Map(prev).set(id, doc));
            return doc;
        }
        catch (error) {
            console.error("Failed to load document:", error);
            return null;
        }
    };
    const handleGeneratePdf = async () => {
        if (!selectedIds.length) {
            toast.error("Selecione pelo menos 1 documento");
            return;
        }
        setIsGenerating(true);
        try {
            const loadedResults = await Promise.all(selectedIds.map(async (id) => {
                const local = printableDocs.find((d) => d.id === id);
                const docIdToFetch = local?.realId || id;
                try {
                    const fresh = await api.getDocument(docIdToFetch) as DocumentItem;
                    return fresh;
                }
                catch {
                    return local ?? null;
                }
            }));
            const validDocs = loadedResults.filter((d): d is DocumentItem => d != null);
            if (validDocs.length === 0) {
                toast.error("Nenhum documento com conteúdo encontrado");
                return;
            }
            const hasStructured = validDocs.some((d) => d.structuredData != null);
            if (hasStructured) {
                const batchDocs: BatchDocument[] = validDocs.map((d) => ({
                    id: d.id,
                    title: d.title || "Documento",
                    type: d.type ?? "",
                    structuredData: d.structuredData,
                    markdown: d.markdown,
                }));
                setSelectedStructuredDocs(batchDocs);
                if (user && getDoctorMissingFields(user).length > 0) {
                    setShowDoctorProfile(true);
                    return;
                }
                if (props.doctorInfo) {
                    setShowPrePrint(true);
                    return;
                }
            }
            const markdownDocs = validDocs.filter((d) => d.markdown != null);
            if (markdownDocs.length === 0) {
                toast.error("Nenhum documento com conteúdo encontrado");
                return;
            }
            const docsForPdf: DocumentToPrint[] = markdownDocs.map((doc) => ({
                id: doc.id,
                title: doc.title || "Documento",
                markdown: doc.markdown || "",
            }));
            const pdfBlob = await generatePdf({
                documents: docsForPdf,
                paperSize,
                doctorName: effectiveDoctorName,
                doctorCrm: effectiveDoctorCrm,
            });
            const url = createBlobUrl(pdfBlob);
            setPdfUrl(url);
            setShowPdfViewer(true);
            onOpenChange(false);
        }
        catch (error) {
            console.error("PDF generation error:", error);
            toast.error("Erro ao gerar PDF");
        }
        finally {
            setIsGenerating(false);
        }
    };
    const handlePrePrintConfirm = async (patient: PatientInfo) => {
        const src = user || props.doctorInfo;
        if (!src)
            return;
        const doctor: DoctorInfo = {
            name: src.name,
            crm: src.crm || undefined,
            rqe: src.rqe || undefined,
            specialty: src.specialty || undefined,
            subSpecialty: src.subSpecialty || undefined,
            clinicName: src.clinicName || undefined,
            address: src.address || undefined,
            addressNumber: src.addressNumber || undefined,
            neighborhood: src.neighborhood || undefined,
            city: src.city || undefined,
            state: src.state || undefined,
            phone: src.phone || undefined,
        };
        try {
            const pdfBlob = await generateStructuredPdf({
                documents: selectedStructuredDocs,
                paperSize,
                doctor,
                patient,
            });
            const url = createBlobUrl(pdfBlob);
            setPdfUrl(url);
            setShowPdfViewer(true);
            setShowPrePrint(false);
            onOpenChange(false);
        }
        catch (error) {
            console.error("Structured PDF generation error:", error);
            toast.error("Erro ao gerar PDF");
        }
    };
    const handleDoctorProfileComplete = () => {
        setShowDoctorProfile(false);
        setShowPrePrint(true);
    };
    const handleClosePdfViewer = () => {
        setShowPdfViewer(false);
        setPdfUrl(null);
    };
    return (<>
      
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md flex flex-col p-0 gap-0 overflow-hidden [&>button:last-child]:hidden">
          <DialogHeader className="px-6 pt-6 pb-4 border-b bg-gradient-to-b from-background to-muted/20 flex-shrink-0">
            <div className="flex items-center justify-between">
              <DialogTitle className="flex items-center gap-3 text-xl">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-teal-600 shadow-lg shadow-teal-500/20">
                  <Printer className="h-5 w-5 text-white"/>
                </div>
                <span>Gerar PDF</span>
              </DialogTitle>
              
              
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Tamanho:</span>
                <div className="flex rounded-lg border bg-muted/50 p-0.5">
                  <button type="button" onClick={() => setPaperSize("A5")} className={cn("px-3 py-1.5 text-sm font-medium rounded-md transition-all duration-200", paperSize === "A5"
            ? "bg-background text-foreground shadow-sm"
            : "text-muted-foreground hover:text-foreground")}>
                    A5
                  </button>
                  <button type="button" onClick={() => setPaperSize("A4")} className={cn("px-3 py-1.5 text-sm font-medium rounded-md transition-all duration-200", paperSize === "A4"
            ? "bg-background text-foreground shadow-sm"
            : "text-muted-foreground hover:text-foreground")}>
                    A4
                  </button>
                </div>
              </div>
            </div>
            <DialogDescription className="text-muted-foreground">
              Selecione os documentos para gerar o PDF
            </DialogDescription>
          </DialogHeader>

          
          <div className="flex flex-col flex-1 min-h-0">
            <div className="p-4 border-b space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"/>
                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar documento..." className="pl-9 bg-background"/>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={selectAll} className="flex-1 gap-1.5 text-xs">
                  <SquareCheck className="h-3.5 w-3.5"/>
                  Todos
                </Button>
                <Button variant="outline" size="sm" onClick={clearSelection} className="flex-1 gap-1.5 text-xs">
                  <RotateCcw className="h-3.5 w-3.5"/>
                  Limpar
                </Button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto max-h-[300px]">
              {filtered.length === 0 ? (<div className="p-4 text-center text-sm text-muted-foreground">
                  <FileText className="h-8 w-8 mx-auto mb-2 opacity-40"/>
                  Nenhum documento encontrado
                </div>) : (<div className="p-2 space-y-1">
                  {filtered.map((doc) => {
                const isSelected = selectedIds.includes(doc.id);
                return (<button key={doc.id} type="button" onClick={() => toggleSelected(doc.id)} className={cn("w-full flex items-center gap-3 p-3 rounded-lg text-left transition-all duration-200", "hover:bg-accent/60", isSelected && "bg-accent/40")}>
                        <div className={cn("flex h-5 w-5 items-center justify-center rounded border-2 transition-all", isSelected
                        ? "bg-teal-500 border-teal-500 text-white"
                        : "border-muted-foreground/30")}>
                          {isSelected && <Check className="h-3 w-3"/>}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">
                            {doc.title || "Documento"}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">
                            {doc.createdAt
                        ? new Date(doc.createdAt).toLocaleDateString("pt-BR")
                        : "—"}
                          </p>
                        </div>
                      </button>);
            })}
                </div>)}
            </div>

            <div className="p-3 border-t bg-muted/30">
              <p className="text-xs text-muted-foreground text-center">
                {selectedIds.length} de {printableDocs.length} selecionado
                {selectedIds.length !== 1 ? "s" : ""}
              </p>
            </div>
          </div>

          <DialogFooter className="px-6 py-4 border-t bg-gradient-to-t from-background to-muted/20 flex-shrink-0">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button onClick={handleGeneratePdf} disabled={!selectedIds.length || isGenerating} className="gap-2 bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 shadow-lg shadow-teal-500/20">
              {isGenerating ? (<>
                  <Loader2 className="h-4 w-4 animate-spin"/>
                  Gerando...
                </>) : (<>
                  <FileText className="h-4 w-4"/>
                  Gerar PDF {selectedIds.length > 0 && `(${selectedIds.length})`}
                </>)}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      
      <PDFViewerModal open={showPdfViewer} onOpenChange={setShowPdfViewer} pdfUrl={pdfUrl} title="Documentos" onClose={handleClosePdfViewer}/>

      
      <DoctorProfileModal open={showDoctorProfile} onOpenChange={setShowDoctorProfile} onComplete={handleDoctorProfileComplete}/>

      
      <PrePrintModal open={showPrePrint} onOpenChange={setShowPrePrint} documents={selectedStructuredDocs} onConfirm={handlePrePrintConfirm} patient={props.patient} consultationId={props.consultationId}/>
    </>);
}
