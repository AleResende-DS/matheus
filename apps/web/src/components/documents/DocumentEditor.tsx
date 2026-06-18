"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { Copy, FileText } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { AnimatedAIButton } from "@/components/ai/animated-ai-button";
import type { StructuredDocumentData, PrescriptionData, ExamRequestData, CertificateData, ReferralData, AttendanceDeclarationData } from "@yourbrand/shared";
const TiptapMarkdownEditor = dynamic(() => import("./TiptapMarkdownEditor").then((m) => m.TiptapMarkdownEditor), { ssr: false });
const PrescriptionEditor = dynamic(() => import("./structured/PrescriptionEditor").then((m) => m.PrescriptionEditor), { ssr: false });
const ExamRequestEditor = dynamic(() => import("./structured/ExamRequestEditor").then((m) => m.ExamRequestEditor), { ssr: false });
const CertificateEditor = dynamic(() => import("./structured/CertificateEditor").then((m) => m.CertificateEditor), { ssr: false });
const ReferralEditor = dynamic(() => import("./structured/ReferralEditor").then((m) => m.ReferralEditor), { ssr: false });
const AttendanceDeclarationEditor = dynamic(() => import("./structured/AttendanceDeclarationEditor").then((m) => m.AttendanceDeclarationEditor), { ssr: false });
type LoadedDocument = {
    id: string;
    title: string;
    markdown?: string | null;
    structuredData?: StructuredDocumentData | null;
    updatedAt?: string;
};
const ALERT_ANALYZABLE_TYPES = ['PRESCRIPTION', 'EXAM_REQUEST', 'REFERRAL'];
export function DocumentEditor(props: {
    documentId: string;
    initialMarkdown?: string;
    documentType?: string;
    patientName?: string;
    consultationDate?: string;
    onGenerateOtherDocuments: () => void;
    onContentChange?: () => void;
    onReady?: () => void;
}) {
    const { documentId, initialMarkdown, documentType, patientName, consultationDate, onGenerateOtherDocuments, onContentChange, onReady } = props;
    const [doc, setDoc] = useState<LoadedDocument | null>(null);
    const [isLoading, setIsLoading] = useState(!initialMarkdown);
    const [markdown, setMarkdown] = useState(initialMarkdown ?? "");
    const [editorRevision, setEditorRevision] = useState(initialMarkdown ? 1 : 0);
    const onReadyRef = useRef(onReady);
    onReadyRef.current = onReady;
    const readyCalledRef = useRef(false);
    useEffect(() => {
        if (!initialMarkdown || readyCalledRef.current)
            return;
        readyCalledRef.current = true;
        const timer = setTimeout(() => onReadyRef.current?.(), 80);
        return () => clearTimeout(timer);
    }, []);
    const [isImproving, setIsImproving] = useState(false);
    const lastSavedRef = useRef<string>("");
    const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const canEdit = !!doc || !!initialMarkdown;
    useEffect(() => {
        const load = async () => {
            try {
                const data = await api.getDocument(documentId);
                const loaded: LoadedDocument = {
                    id: data.id,
                    title: data.title || "Documento",
                    markdown: data.markdown ?? null,
                    structuredData: data.structuredData ?? null,
                    updatedAt: data.updatedAt,
                };
                setDoc(loaded);
                if (!initialMarkdown) {
                    const md = String(loaded.markdown || "");
                    setMarkdown(md);
                    lastSavedRef.current = md;
                    setEditorRevision((r) => r + 1);
                }
                else {
                    lastSavedRef.current = initialMarkdown;
                }
                if (loaded.structuredData) {
                    if (!readyCalledRef.current) {
                        readyCalledRef.current = true;
                        setTimeout(() => onReadyRef.current?.(), 80);
                    }
                }
            }
            catch (error: unknown) {
                console.error(error);
                if (!initialMarkdown) {
                    toast.error(getErrorMessage(error, "Erro ao carregar documento"));
                }
            }
            finally {
                setIsLoading(false);
            }
        };
        load();
    }, [documentId]);
    useEffect(() => {
        if (!canEdit)
            return;
        if (!doc?.id)
            return;
        if (doc.structuredData)
            return;
        if (saveTimeoutRef.current)
            clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = setTimeout(async () => {
            if (markdown === lastSavedRef.current)
                return;
            if (!markdown.trim())
                return;
            try {
                const updated = await api.updateDocumentMarkdown(doc.id, markdown);
                lastSavedRef.current = markdown;
                setDoc((prev) => (prev ? { ...prev, updatedAt: updated?.updatedAt } : prev));
                if (documentType && ALERT_ANALYZABLE_TYPES.includes(documentType)) {
                    onContentChange?.();
                }
            }
            catch {
            }
        }, 700);
        return () => {
            if (saveTimeoutRef.current)
                clearTimeout(saveTimeoutRef.current);
        };
    }, [canEdit, doc?.id, doc?.structuredData, markdown, documentType, onContentChange]);
    const handleStructuredSave = useCallback(async (data: PrescriptionData | ExamRequestData | CertificateData | ReferralData | AttendanceDeclarationData) => {
        if (!doc?.id || !doc.structuredData)
            return;
        try {
            const nextStructured: StructuredDocumentData = { type: doc.structuredData.type, data } as StructuredDocumentData;
            await api.updateDocumentStructuredData(doc.id, nextStructured);
            setDoc((prev) => (prev ? { ...prev, structuredData: nextStructured } : prev));
            if (documentType && ALERT_ANALYZABLE_TYPES.includes(documentType)) {
                onContentChange?.();
            }
        }
        catch {
        }
    }, [doc?.id, doc?.structuredData, documentType, onContentChange]);
    const [copied, setCopied] = useState(false);
    const handleCopyAll = async () => {
        try {
            await navigator.clipboard.writeText(markdown);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
        catch {
            toast.error("Não foi possível copiar");
        }
    };
    const handleImprove = async () => {
        if (!canEdit)
            return;
        const current = markdown.trim();
        if (!current) {
            toast.error("Documento vazio");
            return;
        }
        setIsImproving(true);
        try {
            const updated = await api.improveDocumentMarkdown(documentId);
            const next = String(updated?.markdown || "");
            setMarkdown(next);
            lastSavedRef.current = next;
            setEditorRevision((r) => r + 1);
            toast.success("Documento melhorado");
        }
        catch (error: unknown) {
            console.error(error);
            toast.error(getErrorMessage(error, "Erro ao melhorar documento"));
        }
        finally {
            setIsImproving(false);
        }
    };
    if (isLoading) {
        return (<div className="flex items-center justify-center py-10">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary/30 border-t-primary"/>
      </div>);
    }
    if (!doc && !markdown) {
        return <div className="text-sm text-muted-foreground">Documento não encontrado.</div>;
    }
    const isStructured = !!doc?.structuredData;
    return (<div className={cn("document-editor flex h-full min-h-0 w-full flex-col")}>
      
      <div className="min-h-0 flex-1">
        <div className="relative h-full min-h-0 w-full overflow-hidden [contain:paint]">
          <div className="h-full min-h-0 w-full overflow-y-auto bg-transparent">
            {isStructured && doc?.structuredData?.type === "PRESCRIPTION" ? (<PrescriptionEditor data={doc.structuredData.data as PrescriptionData} onSave={handleStructuredSave}/>) : isStructured && doc?.structuredData?.type === "EXAM_REQUEST" ? (<ExamRequestEditor data={doc.structuredData.data as ExamRequestData} onSave={handleStructuredSave}/>) : isStructured && doc?.structuredData?.type === "CERTIFICATE" ? (<CertificateEditor data={doc.structuredData.data as CertificateData} onSave={handleStructuredSave} patientName={patientName} consultationDate={consultationDate}/>) : isStructured && doc?.structuredData?.type === "REFERRAL" ? (<ReferralEditor data={doc.structuredData.data as ReferralData} onSave={handleStructuredSave}/>) : isStructured && doc?.structuredData?.type === "ATTENDANCE_DECLARATION" ? (<AttendanceDeclarationEditor data={doc.structuredData.data as AttendanceDeclarationData} onSave={handleStructuredSave} patientName={patientName}/>) : (<TiptapMarkdownEditor markdown={markdown} revision={editorRevision} editable={canEdit} onMarkdownChange={setMarkdown} className="h-full min-h-0 w-full document-preview-enhanced"/>)}
          </div>
        </div>
      </div>

      
      <div className="sticky bottom-0 z-10 rounded-xl border bg-card/95 p-3 backdrop-blur">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            {!isStructured && (<>
                <Button variant="outline" size="sm" onClick={handleCopyAll} className="gap-2">
                  <Copy className="h-4 w-4"/>
                  Copiar tudo
                </Button>
                <AnimatedAIButton variant="teal" size="sm" onClick={handleImprove} disabled={isImproving} className="gap-2">
                  Melhorar com IA
                </AnimatedAIButton>
              </>)}
          </div>
          <div className="flex items-center justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={onGenerateOtherDocuments} className="gap-2">
              <FileText className="h-4 w-4"/>
              Gerar outros documentos
            </Button>
          </div>
        </div>
      </div>
    </div>);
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
