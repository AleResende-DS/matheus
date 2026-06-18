"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, Clock, Download, FileText, Pill, ClipboardCheck, Stethoscope, } from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/header";
import { TranscriptionText } from "@/components/consultations/transcription-text";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { DOCUMENT_TYPE_LABELS } from "@yourbrand/shared";
type ConsultationLike = {
    id: string;
    startedAt?: string | null;
    createdAt?: string | null;
    transcriptionText?: string | null;
    doctor?: {
        name?: string;
        gender?: string | null;
    };
};
type DocumentLike = {
    id: string;
    type: "PRESCRIPTION" | "CERTIFICATE" | "EXAM_REQUEST" | "REFERRAL" | "REPORT" | "OTHER";
    title: string;
    createdAt: string;
};
export function CompletedConsultationView(props: {
    consultation: ConsultationLike;
    documents: DocumentLike[];
    onReloadDocuments: () => Promise<void>;
}) {
    const { consultation, documents } = props;
    const doctor = consultation?.doctor;
    const [showTranscription, setShowTranscription] = useState(false);
    const downloadDocument = async (documentId: string) => {
        try {
            const { url } = await api.request<{
                url: string;
            }>(`/documents/${documentId}/download`);
            if (url)
                window.open(url, "_blank");
        }
        catch (error: any) {
            console.error("Error downloading document:", error);
            toast.error(error?.message || "Erro ao baixar documento");
        }
    };
    const documentTypeConfig = {
        PRESCRIPTION: { icon: Pill, color: "text-muted-foreground" },
        CERTIFICATE: { icon: ClipboardCheck, color: "text-muted-foreground" },
        EXAM_REQUEST: { icon: Stethoscope, color: "text-muted-foreground" },
        REFERRAL: { icon: FileText, color: "text-muted-foreground" },
        REPORT: { icon: FileText, color: "text-muted-foreground" },
        OTHER: { icon: FileText, color: "text-muted-foreground" },
    } as const;
    return (<div className="flex flex-col min-h-screen">
      <Header title="Consulta concluída"/>

      <div className="border-b bg-card p-4">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            <Link href="/consultations">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-4 w-4"/>
              </Button>
            </Link>

            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-semibold">Consulta</h2>
                <Badge variant="success" className="gap-2">
                  <span className="inline-block h-2 w-2 rounded-full bg-success"/>
                  Concluída
                </Badge>
              </div>
              <div className="flex items-center gap-4 text-sm text-muted-foreground flex-wrap">
                <span className="flex items-center gap-1">
                  <Calendar className="h-3 w-3"/>
                  {consultation?.startedAt || consultation?.createdAt
            ? new Date(consultation.startedAt || consultation.createdAt!).toLocaleDateString("pt-BR")
            : "—"}
                </span>
                <span className="flex items-center gap-1">
                  <Stethoscope className="h-3 w-3"/>
                  {doctor?.name
            ? (doctor.gender === "DRA" ? "Dra. " : doctor.gender === "DR" ? "Dr. " : "") + doctor.name
            : "Médico"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 p-6 space-y-6">
        
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Transcrição</CardTitle>
              <CardDescription>Somente leitura após conclusão.</CardDescription>
            </div>
            <Button variant="outline" onClick={() => setShowTranscription((v) => !v)}>
              {showTranscription ? "Ocultar" : "Mostrar"}
            </Button>
          </CardHeader>
          {showTranscription && (<CardContent>
              <TranscriptionText text={consultation.transcriptionText} className="bg-muted/20"/>
            </CardContent>)}
        </Card>

        
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Documentos</CardTitle>
              <CardDescription>
                Lista de documentos gerados durante a consulta.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {documents.slice(0, 6).map((doc) => {
            const cfg = documentTypeConfig[doc.type];
            const Icon = cfg.icon;
            const label = DOCUMENT_TYPE_LABELS[doc.type] || doc.type;
            return (<div key={doc.id} className="flex items-center gap-3 p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors">
                      <div className={cn("p-2 rounded-lg bg-muted", cfg.color)}>
                        <Icon className="h-4 w-4"/>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{label}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3"/>
                          {new Date(doc.createdAt).toLocaleTimeString("pt-BR", {
                    hour: "2-digit",
                    minute: "2-digit",
                })}
                        </p>
                      </div>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => downloadDocument(doc.id)}>
                        <Download className="h-4 w-4"/>
                      </Button>
                    </div>);
        })}
              </div>

              {documents.length === 0 && (<div className="text-sm text-muted-foreground border border-dashed rounded-lg p-4">
                  Nenhum documento gerado ainda.
                </div>)}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>);
}
