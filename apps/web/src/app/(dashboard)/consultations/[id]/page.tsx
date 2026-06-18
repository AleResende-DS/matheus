"use client";
import dynamic from "next/dynamic";
import ReactMarkdown from "react-markdown";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { differenceInMinutes } from "date-fns";
import { Copy, FileText, Pause, Pencil, Play, Plus, Printer, Settings2, Square, Upload, CheckCircle2, XCircle, Loader2, AlertCircle, ChevronDown, ChevronRight, Sparkles, User, UserPlus, Heart, Clock, Link2, Hash, CalendarDays, RefreshCw } from "lucide-react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth-context";
import { useBilling } from "@/contexts/billing-context";
import { useTranscription } from "@/hooks/use-transcription";
import { useDocumentAlerts } from "@/hooks/use-document-alerts";
import { useTabOverflow } from "@/hooks/use-tab-overflow";
import { useConsultationEvents } from "@/hooks/use-consultation-events";
import { api } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import { cn } from "@/lib/utils";
import { AlertIndicator } from "@/components/documents/AlertIndicator";
import { AlertsTooltip } from "@/components/documents/AlertsTooltip";
import { TabOverflowMenu } from "@/components/documents/TabOverflowMenu";
import type { OverflowDocument } from "@/components/documents/TabOverflowMenu";
import { PageContentCardBody, PageContentCardHeader, } from "@/components/layout/PageContentCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger, } from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TranscriptionText } from "@/components/consultations/transcription-text";
import { MicrophoneDropdownMenu, MIC_STORAGE_KEY, } from "@/components/consultations/microphone-settings-modal";
import { ChatBubble } from "@/components/chat/chat-bubble";
import { DocumentGenerationSkeleton } from "@/components/documents/DocumentGenerationSkeleton";
import { PatientSelectModal } from '@/components/patients/patient-select-modal';
const DocumentEditor = dynamic(() => import("@/components/documents/DocumentEditor").then((m) => ({ default: m.DocumentEditor })), {
    ssr: false,
    loading: () => (<div className="flex items-center justify-center py-10">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary/30 border-t-primary"/>
      </div>),
});
const TiptapMarkdownEditor = dynamic(() => import("@/components/documents/TiptapMarkdownEditor").then((m) => ({ default: m.TiptapMarkdownEditor })), { ssr: false });
const GenerateDocumentsModal = dynamic(() => import("@/components/consultations/GenerateDocumentsModal").then((m) => ({ default: m.GenerateDocumentsModal })), { ssr: false });
const PrintDocumentsModal = dynamic(() => import("@/components/consultations/PrintDocumentsModal").then((m) => ({ default: m.PrintDocumentsModal })), { ssr: false });
const AnimatedAIButton = dynamic(() => import("@/components/ai/animated-ai-button").then((m) => ({ default: m.AnimatedAIButton })), { ssr: false });
const RECORDING_MODE_STORAGE_KEY = "consultation-recording-mode";
type RecordingMode = "in_person" | "teleconsultation";
type DocumentListItem = {
    id: string;
    title: string;
    type: string;
    format?: "PDF" | "MARKDOWN";
    markdown?: string | null;
    structuredData?: any;
    createdAt: string;
    updatedAt?: string;
    isLoading?: boolean;
    templateKey?: string;
    realId?: string;
    generationStartedAt?: number;
    readAt?: string | null;
};
type ConsultationDetail = {
    id: string;
    title?: string | null;
    transcriptionText?: string | null;
    audioSecondsTotal?: number | null;
    startedAt?: string | null;
    completedAt?: string | null;
    relevantInfo?: string | null;
    relevantFiles?: Array<{
        id: string;
        name: string;
        size: number;
        storageKey?: string | null;
        extractedText: string;
        status: string;
        uploadedAt: string;
        error?: string;
    }> | null;
    documentAlerts?: {
        byDocument: Record<string, {
            alerts: Array<{
                id: string;
                level: 'critical' | 'high' | 'medium' | 'low';
                title: string;
                description: string;
                suggestion: string;
                dismissed: boolean;
            }>;
            generatedAt: string;
        }>;
        lastAnalyzedAt: string;
    } | null;
    doctor?: {
        name?: string | null;
    };
    patient?: {
        id: string;
        name: string;
        birthDate?: string | null;
        gender?: string | null;
        medicalData?: {
            allergies?: string[];
            familyHistory?: string[];
            personalHistory?: string[];
            activeMedications?: string[];
            activeDiagnoses?: string[];
            surgicalHistory?: string[];
            biologicalGender?: string;
            bloodType?: string;
            observations?: string;
        } | null;
    } | null;
};
function formatDateTime(value?: string | Date | null): string {
    if (!value)
        return "—";
    const date = typeof value === "string" ? new Date(value) : value;
    return (date.toLocaleString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    }) || "—");
}
function formatTimer(seconds: number): string {
    const roundedSeconds = Math.floor(seconds);
    const mins = Math.floor(roundedSeconds / 60);
    const secs = roundedSeconds % 60;
    return `${String(mins).padStart(2, "0")}m ${String(secs).padStart(2, "0")}s`;
}
function toUrlWithDocType(basePath: string, searchParams: URLSearchParams, docType: string | null) {
    const next = new URLSearchParams(searchParams.toString());
    if (!docType)
        next.delete("docType");
    else
        next.set("docType", docType);
    const query = next.toString();
    return query ? `${basePath}?${query}` : basePath;
}
function calculateAge(birthDate: string): number {
    const birth = new Date(birthDate);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
        age--;
    }
    return age;
}
function StreamingDocumentPreview({ streamingText, onGenerateOtherDocuments, }: {
    streamingText: string;
    onGenerateOtherDocuments: () => void;
}) {
    const [displayedText, setDisplayedText] = useState("");
    const posRef = useRef(0);
    const streamingTextRef = useRef(streamingText);
    streamingTextRef.current = streamingText;
    useEffect(() => {
        const interval = setInterval(() => {
            const target = streamingTextRef.current;
            const pos = posRef.current;
            if (pos >= target.length)
                return;
            const gap = target.length - pos;
            const advance = gap > 150 ? 18 : gap > 40 ? 10 : 4;
            const next = Math.min(pos + advance, target.length);
            posRef.current = next;
            setDisplayedText(target.slice(0, next));
        }, 30);
        return () => clearInterval(interval);
    }, []);
    return (<div className="document-editor flex h-full min-h-0 w-full flex-col">
      <div className="min-h-0 flex-1">
        <div className="relative h-full min-h-0 w-full overflow-hidden [contain:paint]">
          <div className="h-full min-h-0 w-full overflow-y-auto bg-transparent">
            <div className="document-preview-enhanced">
              <ReactMarkdown>{displayedText}</ReactMarkdown>
            </div>
          </div>
        </div>
      </div>
      <div className="sticky bottom-0 z-10 rounded-xl border bg-card/95 p-3 backdrop-blur">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled className="gap-2">
              <Copy className="h-4 w-4"/>
              Copiar tudo
            </Button>
            <AnimatedAIButton variant="teal" size="sm" disabled className="gap-2">
              Melhorar com IA
            </AnimatedAIButton>
          </div>
          <div className="flex items-center justify-end gap-2">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-3 w-3 animate-spin"/>
              Gerando...
            </div>
            <Button variant="secondary" size="sm" disabled className="gap-2">
              <FileText className="h-4 w-4"/>
              Gerar outros documentos
            </Button>
          </div>
        </div>
      </div>
    </div>);
}
export default function ConsultationDetailPage() {
    const router = useRouter();
    const params = useParams<{
        id: string;
    }>();
    const searchParams = useSearchParams();
    const { user } = useAuth();
    const { canCreateConsultation, showCheckoutModal } = useBilling();
    const queryClient = useQueryClient();
    const consultationId = String(params?.id || "");
    const [isLoading, setIsLoading] = useState(true);
    const [consultation, setConsultation] = useState<ConsultationDetail | null>(null);
    const [documents, setDocuments] = useState<DocumentListItem[]>([]);
    const documentIds = useMemo(() => documents.map((d) => d.id), [documents]);
    const { containerRef: tabsContainerRef, hiddenIds } = useTabOverflow(documentIds);
    const hasOverflow = hiddenIds.length > 0;
    const [streamingContentByKey, setStreamingContentByKey] = useState<Record<string, string>>({});
    const [hasReceivedFirstChunk, setHasReceivedFirstChunk] = useState<Record<string, boolean>>({});
    const [documentInitialMarkdown, setDocumentInitialMarkdown] = useState<Record<string, string>>({});
    const [transcription, setTranscription] = useState("");
    const baseTranscriptionRef = useRef("");
    const sessionTranscriptionRef = useRef("");
    const [relevantInfo, setRelevantInfo] = useState("");
    const [relevantInfoRevision, setRelevantInfoRevision] = useState(0);
    const [savedRelevantFiles, setSavedRelevantFiles] = useState<Array<{
        id: string;
        name: string;
        size: number;
        uploadedAt: string;
    }>>([]);
    const [isFilesDropdownOpen, setIsFilesDropdownOpen] = useState(false);
    const [isFinishing, setIsFinishing] = useState(false);
    const [isExitDialogOpen, setIsExitDialogOpen] = useState(false);
    const pendingNavRef = useRef<{
        type: "push";
        path: string;
    } | {
        type: "back";
    } | null>(null);
    const bypassGuardRef = useRef(false);
    const [isPrintOpen, setIsPrintOpen] = useState(false);
    const [isGenerateDocsOpen, setIsGenerateDocsOpen] = useState(false);
    const [isCreateBlankDocOpen, setIsCreateBlankDocOpen] = useState(false);
    const [blankDocTitle, setBlankDocTitle] = useState("");
    const [blankDocType, setBlankDocType] = useState("REPORT");
    const [isCreatingBlankDoc, setIsCreatingBlankDoc] = useState(false);
    const [selectedMicId, setSelectedMicId] = useState<string | null>(null);
    const [recordingMode, setRecordingMode] = useState<RecordingMode>("in_person");
    const [isRecordingModeMenuOpen, setIsRecordingModeMenuOpen] = useState(false);
    const recordingModeMenuTimerRef = useRef<NodeJS.Timeout | null>(null);
    const markAsReadTimerRef = useRef<NodeJS.Timeout | null>(null);
    const { triggerAnalysis: triggerAlertsAnalysis, dismissAlert: dismissDocumentAlert, getDocumentAlerts, getHighestAlertLevel, } = useDocumentAlerts({
        consultationId,
        initialAlerts: consultation?.documentAlerts ?? null,
        enabled: documents.length > 0,
        debounceMs: 7000,
    });
    const ALERT_ANALYZABLE_TYPES = ['PRESCRIPTION', 'EXAM_REQUEST', 'REFERRAL'];
    const wasGeneratingRef = useRef(false);
    useEffect(() => {
        const analyzableDocs = documents.filter((d) => ALERT_ANALYZABLE_TYPES.includes(d.type));
        const hasLoadingAnalyzableDocs = analyzableDocs.some((d) => d.isLoading);
        if (wasGeneratingRef.current && !hasLoadingAnalyzableDocs && analyzableDocs.length > 0) {
            triggerAlertsAnalysis(10000);
        }
        wasGeneratingRef.current = hasLoadingAnalyzableDocs;
    }, [documents, triggerAlertsAnalysis]);
    useEffect(() => {
        const saved = localStorage.getItem(MIC_STORAGE_KEY);
        if (saved) {
            setSelectedMicId(saved);
        }
    }, []);
    useEffect(() => {
        const saved = localStorage.getItem(RECORDING_MODE_STORAGE_KEY);
        if (saved === "teleconsultation" || saved === "in_person") {
            setRecordingMode(saved);
        }
    }, []);
    const handleRecordingModeChange = useCallback((mode: RecordingMode) => {
        setRecordingMode(mode);
        localStorage.setItem(RECORDING_MODE_STORAGE_KEY, mode);
    }, []);
    const openRecordingModeMenu = useCallback(() => {
        if (recordingModeMenuTimerRef.current) {
            clearTimeout(recordingModeMenuTimerRef.current);
        }
        setIsRecordingModeMenuOpen(true);
    }, []);
    const scheduleCloseRecordingModeMenu = useCallback(() => {
        if (recordingModeMenuTimerRef.current) {
            clearTimeout(recordingModeMenuTimerRef.current);
        }
        recordingModeMenuTimerRef.current = setTimeout(() => {
            setIsRecordingModeMenuOpen(false);
        }, 120);
    }, []);
    useEffect(() => {
        return () => {
            if (recordingModeMenuTimerRef.current) {
                clearTimeout(recordingModeMenuTimerRef.current);
            }
        };
    }, []);
    const [isPatientSummaryOpen, setIsPatientSummaryOpen] = useState(false);
    const [isMedicalDataOpen, setIsMedicalDataOpen] = useState(false);
    const [summaryText, setSummaryText] = useState<string | null>(null);
    const [isSummaryLoading, setIsSummaryLoading] = useState(false);
    const [showPatientSelect, setShowPatientSelect] = useState(false);
    const [isUploadingAudio, setIsUploadingAudio] = useState(false);
    const [uploadedFile, setUploadedFile] = useState<File | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [uploadProgress, setUploadProgress] = useState<string>("");
    const [persistedAudioSecondsTotal, setPersistedAudioSecondsTotal] = useState<number>(0);
    const [hasUploadedAudio, setHasUploadedAudio] = useState(false);
    const relevantFilesInputRef = useRef<HTMLInputElement>(null);
    const [relevantFiles, setRelevantFiles] = useState<File[]>([]);
    const [isRelevantDragging, setIsRelevantDragging] = useState(false);
    type FileStatus = 'pending' | 'processing' | 'completed' | 'error';
    type ProcessingFileState = {
        file: File;
        status: FileStatus;
        error?: string;
        extractedText?: string;
    };
    const [processingFiles, setProcessingFiles] = useState<Map<string, ProcessingFileState>>(new Map());
    const processingFilesRef = useRef<Map<string, ProcessingFileState>>(new Map());
    const [isProcessingBatch, setIsProcessingBatch] = useState(false);
    const [pendingProcessCount, setPendingProcessCount] = useState(0);
    const fileProcessTimerRef = useRef<NodeJS.Timeout | null>(null);
    const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);
    const relevantInfoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);
    const [consultationTitle, setConsultationTitle] = useState("");
    const [isEditingTitle, setIsEditingTitle] = useState(false);
    useEffect(() => {
        processingFilesRef.current = processingFiles;
    }, [processingFiles]);
    const combineTranscriptions = useCallback((base: string, addition: string) => {
        const nextAddition = addition?.trim();
        if (!nextAddition)
            return base;
        const trimmedBase = base.trimEnd();
        return trimmedBase ? `${trimmedBase}\n\n${nextAddition}` : nextAddition;
    }, []);
    const handleTranscript = useCallback((text: string, isFinal: boolean) => {
        sessionTranscriptionRef.current = text;
        const combined = combineTranscriptions(baseTranscriptionRef.current, text);
        setTranscription(combined);
        if (!isFinal)
            return;
    }, [combineTranscriptions]);
    const handleTranscriptionComplete = useCallback((fullText: string) => {
        const combined = combineTranscriptions(baseTranscriptionRef.current, fullText);
        baseTranscriptionRef.current = combined;
        sessionTranscriptionRef.current = "";
        setTranscription(combined);
    }, [combineTranscriptions]);
    const { isRecording, isPaused, isProcessing, recordingTime, audioLevel, startRecording, pauseRecording, resumeRecording, stopRecording, requestIntermediateTranscription, } = useTranscription({
        consultationId,
        deviceId: selectedMicId || undefined,
        onTranscript: handleTranscript,
        onTranscriptionComplete: handleTranscriptionComplete,
        onTranscriptionSaved: (audioSeconds, isIntermediate) => {
            if (!audioSeconds)
                return;
            if (!isIntermediate) {
                setPersistedAudioSecondsTotal((prev) => prev + audioSeconds);
            }
        },
        onTitleGenerated: (title) => setConsultationTitle(title),
        onError: (err) => toast.error(err),
    });
    useConsultationEvents(consultationId, {
        onTranscriptionUpdated: (transcriptionText) => {
            if (!isRecording) {
                baseTranscriptionRef.current = transcriptionText;
                sessionTranscriptionRef.current = "";
                setTranscription(transcriptionText);
            }
        },
        onRelevantFileProcessed: (file) => {
            setSavedRelevantFiles((prev) => {
                if (prev.some((f) => f.id === file.id))
                    return prev;
                return [...prev, { id: file.id, name: file.name, size: file.size, uploadedAt: file.uploadedAt }];
            });
            if (file.relevantInfo) {
                setRelevantInfo(file.relevantInfo);
                setRelevantInfoRevision((r) => r + 1);
            }
            toast.success(`Arquivo "${file.name}" processado pelo aplicativo`);
        },
    });
    const activeDocType = searchParams?.get("docType") ?? null;
    const documentsById = useMemo(() => new Map(documents.map((d) => [d.id, d])), [documents]);
    const activeTabValue = useMemo(() => {
        if (activeDocType === "info")
            return "info";
        if (activeDocType && documentsById.has(activeDocType))
            return activeDocType;
        return "consultation";
    }, [activeDocType, documentsById]);
    const totalAudioSeconds = useMemo(() => {
        return persistedAudioSecondsTotal + (isRecording ? recordingTime : 0);
    }, [isRecording, persistedAudioSecondsTotal, recordingTime]);
    const canGenerateDocuments = useMemo(() => {
        const hasTranscription = Boolean(transcription.trim());
        const hasMinimumAudio = totalAudioSeconds >= 60;
        if (isRecording) {
            return hasMinimumAudio;
        }
        const hasAudioSource = hasMinimumAudio || hasUploadedAudio;
        return hasTranscription && hasAudioSource;
    }, [isRecording, totalAudioSeconds, transcription, hasUploadedAudio]);
    const durationLabel = useMemo(() => {
        const startedAt = consultation?.startedAt ? new Date(consultation.startedAt) : null;
        const completedAt = consultation?.completedAt ? new Date(consultation.completedAt) : null;
        if (!startedAt)
            return "—";
        const end = completedAt || new Date();
        const mins = Math.max(0, differenceInMinutes(end, startedAt));
        return `${mins} min`;
    }, [consultation?.completedAt, consultation?.startedAt]);
    const ensureConsultationStarted = useCallback(async (pendingAction: () => void | Promise<void>): Promise<boolean> => {
        if (!canCreateConsultation) {
            showCheckoutModal();
            return false;
        }
        await pendingAction();
        return true;
    }, [canCreateConsultation, showCheckoutModal]);
    const loadConsultation = useCallback(async () => {
        if (!consultationId)
            return;
        setIsLoading(true);
        try {
            const data = await api.getConsultation(consultationId);
            setConsultation(data as ConsultationDetail);
            const audioSeconds = Number((data as any)?.audioSecondsTotal || 0);
            setPersistedAudioSecondsTotal(audioSeconds);
            if (audioSeconds > 0) {
                setHasUploadedAudio(true);
            }
            const existing = String(data?.transcriptionText || "");
            setTranscription(existing);
            baseTranscriptionRef.current = existing;
            sessionTranscriptionRef.current = "";
            setConsultationTitle((data as any)?.title || "");
            const existingRelevantInfo = String((data as any)?.relevantInfo || "");
            setRelevantInfo(existingRelevantInfo);
            setRelevantInfoRevision((r) => r + 1);
            const existingRelevantFiles = ((data as any)?.relevantFiles || []) as Array<any>;
            setSavedRelevantFiles(existingRelevantFiles.map((f: any) => ({
                id: f.id,
                name: f.name,
                size: f.size,
                uploadedAt: f.uploadedAt,
            })));
            if (existingRelevantFiles.length > 0) {
                setIsFilesDropdownOpen(true);
            }
            const docs = await api.getConsultationDocuments(consultationId);
            const sortedDocs = (docs || [])
                .map((doc: any) => ({
                ...doc,
                templateKey: doc.content?.templateKey,
            }))
                .sort((a: any, b: any) => {
                const dateA = new Date(a.createdAt).getTime();
                const dateB = new Date(b.createdAt).getTime();
                return dateA - dateB;
            });
            setDocuments(sortedDocs);
        }
        catch (error: unknown) {
            console.error(error);
            toast.error(getErrorMessage(error, "Erro ao carregar consulta"));
            router.push("/consultations");
        }
        finally {
            setIsLoading(false);
        }
    }, [consultationId, router]);
    useEffect(() => {
        loadConsultation();
    }, [loadConsultation]);
    useEffect(() => {
        if (!isRecording)
            return;
        const message = "Você está com uma gravação ativa. Se sair ou atualizar a página, você pode perder a gravação em andamento. Deseja continuar?";
        const onBeforeUnload = (event: BeforeUnloadEvent) => {
            event.preventDefault();
            event.returnValue = "";
        };
        const onDocumentClickCapture = (event: MouseEvent) => {
            if (event.defaultPrevented)
                return;
            if (event.button !== 0)
                return;
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
                return;
            const target = event.target as HTMLElement | null;
            const anchor = target?.closest?.("a") as HTMLAnchorElement | null;
            if (!anchor)
                return;
            const href = anchor.getAttribute("href") || "";
            if (!href)
                return;
            if (href.startsWith("#"))
                return;
            if (anchor.target && anchor.target !== "_self")
                return;
            if (anchor.hasAttribute("download"))
                return;
            const ok = window.confirm(message);
            if (!ok) {
                event.preventDefault();
                event.stopPropagation();
            }
        };
        const allowPopRef = { current: false };
        const onPopState = () => {
            if (allowPopRef.current)
                return;
            const ok = window.confirm(message);
            if (ok) {
                allowPopRef.current = true;
                window.history.back();
                return;
            }
            window.history.pushState(null, "", window.location.href);
        };
        window.history.pushState(null, "", window.location.href);
        window.addEventListener("beforeunload", onBeforeUnload);
        window.addEventListener("popstate", onPopState);
        document.addEventListener("click", onDocumentClickCapture, true);
        return () => {
            window.removeEventListener("beforeunload", onBeforeUnload);
            window.removeEventListener("popstate", onPopState);
            document.removeEventListener("click", onDocumentClickCapture, true);
        };
    }, [isRecording]);
    useEffect(() => {
        if (!consultation || consultation.completedAt || isRecording)
            return;
        const onBeforeUnload = (e: BeforeUnloadEvent) => {
            e.preventDefault();
            e.returnValue = "";
        };
        const onDocumentClickCapture = (event: MouseEvent) => {
            if (event.defaultPrevented)
                return;
            if (event.button !== 0)
                return;
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
                return;
            const anchor = (event.target as HTMLElement | null)?.closest?.("a") as HTMLAnchorElement | null;
            if (!anchor)
                return;
            const href = anchor.getAttribute("href") || "";
            if (!href || href.startsWith("#"))
                return;
            if (anchor.target && anchor.target !== "_self")
                return;
            if (anchor.hasAttribute("download"))
                return;
            if (href.startsWith("http://") || href.startsWith("https://"))
                return;
            if (href.includes(`/consultations/${consultationId}`))
                return;
            event.preventDefault();
            event.stopPropagation();
            pendingNavRef.current = { type: "push", path: href };
            setIsExitDialogOpen(true);
        };
        const onPopState = () => {
            if (bypassGuardRef.current)
                return;
            pendingNavRef.current = { type: "back" };
            setIsExitDialogOpen(true);
            window.history.pushState(null, "", window.location.href);
        };
        window.history.pushState(null, "", window.location.href);
        window.addEventListener("beforeunload", onBeforeUnload);
        window.addEventListener("popstate", onPopState);
        document.addEventListener("click", onDocumentClickCapture, true);
        return () => {
            window.removeEventListener("beforeunload", onBeforeUnload);
            window.removeEventListener("popstate", onPopState);
            document.removeEventListener("click", onDocumentClickCapture, true);
        };
    }, [consultationId, consultation, isRecording]);
    const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    useEffect(() => {
        if (!consultationId)
            return;
        if (saveTimeoutRef.current)
            clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = setTimeout(async () => {
            const text = transcription.trim();
            try {
                if (!text)
                    return;
                await api.request(`/consultations/${consultationId}/transcription`, {
                    method: "PATCH",
                    body: { text: transcription },
                });
            }
            catch {
            }
        }, 1200);
        return () => {
            if (saveTimeoutRef.current)
                clearTimeout(saveTimeoutRef.current);
        };
    }, [consultationId, transcription]);
    const handleTabChange = (value: string) => {
        const basePath = `/consultations/${consultationId}`;
        const currentParams = new URLSearchParams(searchParams?.toString() ?? "");
        const nextUrl = value === "consultation"
            ? toUrlWithDocType(basePath, currentParams, null)
            : toUrlWithDocType(basePath, currentParams, value);
        router.replace(nextUrl);
    };
    const handleCopyLink = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href);
            toast.success("Link copiado");
        }
        catch {
            toast.error("Não foi possível copiar o link");
        }
    };
    const handleLinkPatient = async (patientId?: string) => {
        if (!patientId)
            return;
        try {
            await api.updateConsultationPatient(consultation!.id, patientId);
            toast.success('Paciente vinculado.');
            loadConsultation();
        }
        catch (error: any) {
            toast.error(error?.message || 'Erro ao vincular paciente.');
        }
    };
    const handleFinish = async () => {
        setIsFinishing(true);
        try {
            await api.request(`/consultations/${consultationId}/complete`, { method: "POST" });
            toast.success("Consulta finalizada");
            queryClient.invalidateQueries({ queryKey: queryKeys.consultations.all });
            bypassGuardRef.current = true;
            router.push("/consultations");
        }
        catch (error: unknown) {
            console.error(error);
            toast.error(getErrorMessage(error, "Erro ao finalizar consulta"));
            setIsFinishing(false);
        }
    };
    const handleExitWithoutFinishing = useCallback(() => {
        bypassGuardRef.current = true;
        setIsExitDialogOpen(false);
        const pending = pendingNavRef.current;
        pendingNavRef.current = null;
        if (pending?.type === "back") {
            window.history.go(-2);
        }
        else if (pending?.type === "push") {
            router.push(pending.path);
        }
        else {
            router.push("/consultations");
        }
    }, [router]);
    const handleOpenPrint = () => setIsPrintOpen(true);
    const handleCreateBlankDoc = async () => {
        if (!blankDocTitle.trim())
            return;
        setIsCreatingBlankDoc(true);
        try {
            const { documentId } = await api.createBlankDocument(consultationId, {
                title: blankDocTitle.trim(),
                type: blankDocType,
            });
            setDocuments((prev) => [
                ...prev,
                {
                    id: documentId,
                    title: blankDocTitle.trim(),
                    type: blankDocType,
                    createdAt: new Date().toISOString(),
                    readAt: new Date().toISOString(),
                },
            ]);
            setIsCreateBlankDocOpen(false);
            setBlankDocTitle("");
            setBlankDocType("REPORT");
            const basePath = `/consultations/${consultationId}`;
            const currentParams = new URLSearchParams(searchParams?.toString() ?? "");
            router.replace(toUrlWithDocType(basePath, currentParams, documentId));
        }
        catch (error: unknown) {
            toast.error(getErrorMessage(error, "Erro ao criar documento"));
        }
        finally {
            setIsCreatingBlankDoc(false);
        }
    };
    const swapInProgressRef = useRef(false);
    const handleSelectOverflowTab = useCallback((hiddenDocId: string) => {
        swapInProgressRef.current = true;
        setDocuments((prev) => {
            const visibleDocIds = prev
                .map((d) => d.id)
                .filter((id) => !hiddenIds.includes(id));
            const lastVisibleId = visibleDocIds[visibleDocIds.length - 1];
            if (!lastVisibleId)
                return prev;
            const arr = [...prev];
            const hiddenIdx = arr.findIndex((d) => d.id === hiddenDocId);
            const lastVisIdx = arr.findIndex((d) => d.id === lastVisibleId);
            if (hiddenIdx === -1 || lastVisIdx === -1)
                return prev;
            [arr[hiddenIdx], arr[lastVisIdx]] = [arr[lastVisIdx], arr[hiddenIdx]];
            return arr;
        });
        const basePath = `/consultations/${consultationId}`;
        const currentParams = new URLSearchParams(searchParams?.toString() ?? "");
        router.replace(toUrlWithDocType(basePath, currentParams, hiddenDocId));
        setTimeout(() => { swapInProgressRef.current = false; }, 300);
    }, [hiddenIds, consultationId, searchParams, router]);
    const overflowDocuments: OverflowDocument[] = useMemo(() => documents
        .filter((d) => hiddenIds.includes(d.id))
        .map((doc) => {
        const realDocId = doc.realId || doc.id;
        const alertLevel = !doc.isLoading ? getHighestAlertLevel(realDocId) : null;
        const isUnread = !doc.isLoading && !doc.readAt;
        return {
            id: doc.id,
            title: doc.title,
            isLoading: doc.isLoading,
            alertLevel,
            isUnread,
        };
    }), [documents, hiddenIds, getHighestAlertLevel]);
    useEffect(() => {
        if (swapInProgressRef.current)
            return;
        if (!hiddenIds.includes(activeTabValue))
            return;
        const activeDoc = documents.find((d) => d.id === activeTabValue);
        if (!activeDoc)
            return;
        handleSelectOverflowTab(activeTabValue);
    }, [hiddenIds, activeTabValue, handleSelectOverflowTab, documents]);
    const handleAudioSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file)
            return;
        setUploadedFile(file);
    };
    const clearUploadedFile = () => {
        setUploadedFile(null);
        if (fileInputRef.current)
            fileInputRef.current.value = "";
    };
    const getAudioDurationSeconds = (file: File): Promise<number | null> => new Promise((resolve) => {
        try {
            const url = URL.createObjectURL(file);
            const audio = new Audio();
            audio.preload = "metadata";
            audio.src = url;
            audio.onloadedmetadata = () => {
                const duration = Number(audio.duration);
                URL.revokeObjectURL(url);
                resolve(Number.isFinite(duration) && duration > 0 ? duration : null);
            };
            audio.onerror = () => {
                URL.revokeObjectURL(url);
                resolve(null);
            };
        }
        catch {
            resolve(null);
        }
    });
    const doProcessAudioUpload = useCallback(async () => {
        if (!uploadedFile)
            return;
        setIsUploadingAudio(true);
        setUploadProgress("Enviando áudio...");
        const baseText = transcription;
        baseTranscriptionRef.current = transcription;
        try {
            const durationSeconds = await getAudioDurationSeconds(uploadedFile);
            const durationSecondsInt = durationSeconds && Number.isFinite(durationSeconds) && durationSeconds > 0
                ? Math.max(1, Math.round(durationSeconds))
                : null;
            const formData = new FormData();
            formData.append("audio", uploadedFile, uploadedFile.name || "audio.mp3");
            const uploadResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333"}/api/ai/upload-audio`, {
                method: "POST",
                credentials: "include",
                body: formData,
            });
            if (!uploadResponse.ok) {
                const errorData = await uploadResponse.json().catch(() => ({}));
                throw new Error(errorData.data?.message || errorData.message || "Falha no upload do áudio");
            }
            const uploadData = await uploadResponse.json();
            const { uploadId, fileUri, fileName } = uploadData.data || uploadData;
            setUploadProgress("Transcrevendo com IA...");
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333"}/api/ai/transcribe-with-file`, {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    uploadId,
                    fileUri,
                    fileName,
                    consultationId,
                    audioSeconds: durationSecondsInt ?? undefined,
                }),
            });
            if (!response.ok)
                throw new Error("Falha ao processar áudio");
            const reader = response.body?.getReader();
            const decoder = new TextDecoder();
            let fullText = "";
            let didSave = false;
            if (reader) {
                while (true) {
                    const { done, value } = await reader.read();
                    if (done)
                        break;
                    const chunk = decoder.decode(value);
                    const lines = chunk.split("\n");
                    for (const line of lines) {
                        if (!line.startsWith("data: "))
                            continue;
                        try {
                            const data = JSON.parse(line.slice(6));
                            if (data.type === "chunk" && data.text) {
                                fullText += data.text;
                                setTranscription(combineTranscriptions(baseText, fullText));
                            }
                            if (data.type === "saved" || data.type === "done" || data.type === "warning") {
                                fullText = data.fullText || fullText;
                                const combined = combineTranscriptions(baseText, fullText);
                                setTranscription(combined);
                                baseTranscriptionRef.current = combined;
                                sessionTranscriptionRef.current = "";
                            }
                            if (data.type === "saved")
                                didSave = true;
                            if (data.type === "title" && data.title) {
                                setConsultationTitle(data.title);
                            }
                        }
                        catch {
                        }
                    }
                }
            }
            toast.success("Áudio processado");
            if (didSave && durationSecondsInt) {
                setPersistedAudioSecondsTotal((prev) => prev + durationSecondsInt);
            }
            setHasUploadedAudio(true);
            clearUploadedFile();
        }
        catch (error: unknown) {
            console.error(error);
            toast.error(getErrorMessage(error, "Erro ao processar áudio"));
        }
        finally {
            setIsUploadingAudio(false);
            setUploadProgress("");
        }
    }, [uploadedFile, transcription, consultationId, combineTranscriptions]);
    const processAudioUpload = async () => {
        if (!uploadedFile)
            return;
        await ensureConsultationStarted(doProcessAudioUpload);
    };
    const handleStopRecording = () => {
        stopRecording();
    };
    const handleAddRelevantFiles = (files: File[]) => {
        if (!files.length)
            return;
        const accepted = files.filter((f) => {
            const type = (f.type || "").toLowerCase();
            if (type.startsWith("image/"))
                return true;
            if (type === "application/pdf")
                return true;
            return false;
        });
        if (!accepted.length)
            return;
        setRelevantFiles((prev) => [...prev, ...accepted]);
        const newFiles = new Map(processingFiles);
        accepted.forEach((file) => {
            const key = `${file.name}-${file.size}-${file.lastModified}`;
            if (!newFiles.has(key)) {
                newFiles.set(key, { file, status: 'pending' });
            }
        });
        setProcessingFiles(newFiles);
        setPendingProcessCount(Array.from(newFiles.values()).filter(f => f.status === 'pending').length);
        if (fileProcessTimerRef.current) {
            clearTimeout(fileProcessTimerRef.current);
        }
        fileProcessTimerRef.current = setTimeout(() => {
            processRelevantFilesBatch();
        }, 10000);
    };
    const processRelevantFilesBatch = async () => {
        const filesToProcess = Array.from(processingFilesRef.current.entries()).filter(([, state]) => state.status === 'pending');
        if (!filesToProcess.length)
            return;
        setIsProcessingBatch(true);
        setPendingProcessCount(0);
        let lastRelevantInfo: string | null = null;
        for (const [key, state] of filesToProcess) {
            setProcessingFiles((prev) => {
                const updated = new Map(prev);
                updated.set(key, { ...state, status: 'processing' });
                return updated;
            });
            try {
                const result = await api.processRelevantFile(consultationId, state.file);
                setProcessingFiles((prev) => {
                    const updated = new Map(prev);
                    updated.set(key, {
                        ...state,
                        status: 'completed',
                        extractedText: result.extractedText,
                    });
                    return updated;
                });
                if (result.relevantInfo)
                    lastRelevantInfo = result.relevantInfo;
            }
            catch (error: unknown) {
                console.error('Error processing file:', error);
                setProcessingFiles((prev) => {
                    const updated = new Map(prev);
                    updated.set(key, {
                        ...state,
                        status: 'error',
                        error: getErrorMessage(error, 'Erro ao processar arquivo'),
                    });
                    return updated;
                });
            }
        }
        setIsProcessingBatch(false);
        if (lastRelevantInfo !== null) {
            setRelevantInfo(lastRelevantInfo);
            setRelevantInfoRevision((r) => r + 1);
            if (autoSaveTimerRef.current)
                clearTimeout(autoSaveTimerRef.current);
            autoSaveTimerRef.current = setTimeout(() => {
                toast.success('Informações extraídas dos arquivos adicionadas com sucesso!');
            }, 2000);
        }
    };
    const retryFileProcessing = async (fileKey: string) => {
        const fileState = processingFiles.get(fileKey);
        if (!fileState)
            return;
        setProcessingFiles((prev) => {
            const updated = new Map(prev);
            updated.set(fileKey, { ...fileState, status: 'processing', error: undefined });
            return updated;
        });
        try {
            const result = await api.processRelevantFile(consultationId, fileState.file);
            setProcessingFiles((prev) => {
                const updated = new Map(prev);
                updated.set(fileKey, {
                    ...fileState,
                    status: 'completed',
                    extractedText: result.extractedText,
                });
                return updated;
            });
            if (result.relevantInfo) {
                setRelevantInfo(result.relevantInfo);
                setRelevantInfoRevision((r) => r + 1);
            }
            toast.success('Arquivo processado com sucesso!');
        }
        catch (error: unknown) {
            console.error('Error processing file:', error);
            setProcessingFiles((prev) => {
                const updated = new Map(prev);
                updated.set(fileKey, {
                    ...fileState,
                    status: 'error',
                    error: getErrorMessage(error, 'Erro ao processar arquivo'),
                });
                return updated;
            });
        }
    };
    const handleCancelPendingFile = (fileKey: string) => {
        setProcessingFiles((prev) => {
            const updated = new Map(prev);
            updated.delete(fileKey);
            return updated;
        });
        const parts = fileKey.split('-');
        const lastModified = parseInt(parts[parts.length - 1]);
        setRelevantFiles((prev) => prev.filter((f) => f.lastModified !== lastModified));
        setPendingProcessCount((prev) => Math.max(0, prev - 1));
        const remainingPending = Array.from(processingFilesRef.current.values())
            .filter((f) => f.status === 'pending').length - 1;
        if (remainingPending === 0 && fileProcessTimerRef.current) {
            clearTimeout(fileProcessTimerRef.current);
            fileProcessTimerRef.current = null;
        }
    };
    const handleDeleteSavedFile = async (fileId: string) => {
        try {
            await api.deleteRelevantFile(consultationId, fileId);
            setSavedRelevantFiles((prev) => prev.filter((f) => f.id !== fileId));
            const data = await api.getConsultation(consultationId);
            const updatedRelevantInfo = String((data as any)?.relevantInfo || "");
            setRelevantInfo(updatedRelevantInfo);
            setRelevantInfoRevision((r) => r + 1);
            toast.success('Arquivo removido com sucesso!');
        }
        catch (error) {
            console.error('Failed to delete file:', error);
            toast.error('Falha ao remover o arquivo. Tente novamente.');
        }
    };
    const relevantPlaceholderTitle = "Mais contexto, melhores resultados 🚀";
    const relevantPlaceholderText = "Forneça o histórico clínico para uma análise mais precisa. Você pode anexar laudos, resultados de exames (PDF ou imagens) e descrições detalhadas. Nossa IA utilizará esses dados para fundamentar a geração de documentos e relatórios personalizados.\n\nPara começar, clique no botão acima ou arraste os arquivos para esta área.";
    useEffect(() => {
        return () => {
            if (fileProcessTimerRef.current) {
                clearTimeout(fileProcessTimerRef.current);
            }
            if (autoSaveTimerRef.current) {
                clearTimeout(autoSaveTimerRef.current);
            }
            if (relevantInfoSaveTimerRef.current) {
                clearTimeout(relevantInfoSaveTimerRef.current);
            }
            if (markAsReadTimerRef.current) {
                clearTimeout(markAsReadTimerRef.current);
            }
        };
    }, []);
    useEffect(() => {
        if (markAsReadTimerRef.current) {
            clearTimeout(markAsReadTimerRef.current);
            markAsReadTimerRef.current = null;
        }
        if (activeTabValue === "info" || activeTabValue === "consultation") {
            return;
        }
        const activeDoc = documentsById.get(activeTabValue);
        if (!activeDoc)
            return;
        if (activeDoc.isLoading || activeDoc.readAt) {
            return;
        }
        const realDocumentId = activeDoc.realId || activeDoc.id;
        if (realDocumentId.startsWith("loading-")) {
            return;
        }
        markAsReadTimerRef.current = setTimeout(async () => {
            try {
                await api.markDocumentAsRead(realDocumentId);
                setDocuments((prev) => prev.map((doc) => doc.id === activeTabValue || doc.realId === realDocumentId
                    ? { ...doc, readAt: new Date().toISOString() }
                    : doc));
            }
            catch (error) {
                console.error("Failed to mark document as read:", error);
            }
        }, 2000);
        return () => {
            if (markAsReadTimerRef.current) {
                clearTimeout(markAsReadTimerRef.current);
                markAsReadTimerRef.current = null;
            }
        };
    }, [activeTabValue, documentsById]);
    const handleTitleChange = (newValue: string) => {
        setConsultationTitle(newValue);
    };
    const handleTitleBlur = () => {
        setIsEditingTitle(false);
        api.updateConsultationTitle(consultationId, consultationTitle).then(() => {
            queryClient.invalidateQueries({ queryKey: queryKeys.consultations.sidebar() });
        }).catch((error) => {
            console.error('Failed to save consultation title:', error);
        });
    };
    const handleRelevantInfoChange = (newValue: string) => {
        setRelevantInfo(newValue);
        if (relevantInfoSaveTimerRef.current) {
            clearTimeout(relevantInfoSaveTimerRef.current);
        }
        relevantInfoSaveTimerRef.current = setTimeout(() => {
            api.updateRelevantInfo(consultationId, newValue).catch((error) => {
                console.error('Failed to auto-save relevant info:', error);
            });
        }, 3000);
    };
    if (isLoading) {
        return (<div className="flex flex-1 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary/30 border-t-primary"/>
      </div>);
    }
    return (<>
      <PageContentCardHeader>
        <div className="min-w-0">
          {isEditingTitle ? (<Input value={consultationTitle} onChange={(e) => handleTitleChange(e.target.value)} onBlur={handleTitleBlur} onKeyDown={(e) => {
                if (e.key === "Enter")
                    handleTitleBlur();
            }} autoFocus className="text-xl font-semibold h-auto py-1 px-2 max-w-md" maxLength={120}/>) : (<div className="flex items-center gap-2">
              <div className="flex items-center gap-2 cursor-pointer group min-w-0" onClick={() => setIsEditingTitle(true)}>
                <h1 className="truncate text-xl font-semibold group-hover:text-primary transition-colors">
                  {consultationTitle || "Consulta"}
                </h1>
                <Pencil className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0"/>
              </div>
              {!consultation?.patient && (<Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => setShowPatientSelect(true)} title="Vincular paciente">
                  <UserPlus className="h-4 w-4"/>
                </Button>)}
            </div>)}
          <p className="truncate text-sm text-muted-foreground">
            {isEditingTitle
            ? "Pressione Enter ou clique fora para confirmar"
            : consultation?.patient
                ? <><span className="cursor-pointer hover:underline" onClick={() => handleTabChange("info")}>{consultation.patient.name}</span>{` · ${formatDateTime(consultation?.startedAt ?? (consultation as any)?.createdAt)}`}</>
                : formatDateTime(consultation?.startedAt ?? (consultation as any)?.createdAt)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" className="gap-2" onClick={handleOpenPrint}>
            <Printer className="h-4 w-4"/>
            Imprimir
          </Button>
          <Button onClick={handleFinish} disabled={isFinishing} className="gap-2">
            <FileText className="h-4 w-4"/>
            Finalizar
          </Button>
        </div>
      </PageContentCardHeader>

      
      <div className="border-b bg-card/95 backdrop-blur">
        <div className="px-6 py-3">
          <Tabs value={activeTabValue} onValueChange={handleTabChange}>
            <div className="flex items-center">
              <TabsList className="w-full justify-start overflow-hidden" ref={tabsContainerRef}>
                <TabsTrigger value="info">Informações</TabsTrigger>
                <TabsTrigger value="consultation">Consulta</TabsTrigger>
                {documents.map((doc) => {
            const isUnread = !doc.isLoading && !doc.readAt;
            const realDocId = doc.realId || doc.id;
            const alertLevel = !doc.isLoading ? getHighestAlertLevel(realDocId) : null;
            const docAlerts = !doc.isLoading ? getDocumentAlerts(realDocId) : [];
            return (<TabsTrigger key={doc.id} value={doc.id} data-tab-id={doc.id} className="relative max-w-[220px] gap-2">
                      {doc.isLoading && <Loader2 className="h-3 w-3 animate-spin"/>}
                      <span className="truncate">{doc.title || "Documento"}</span>
                      {alertLevel && docAlerts.length > 0 && (<AlertsTooltip alerts={docAlerts} onDismiss={(alertId) => dismissDocumentAlert(realDocId, alertId)}>
                          <AlertIndicator level={alertLevel}/>
                        </AlertsTooltip>)}
                      {isUnread && !alertLevel && (<span className="absolute -right-0.5 -top-0.5 flex h-2.5 w-2.5">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500"></span>
                        </span>)}
                    </TabsTrigger>);
        })}
                {!hasOverflow && (<button onClick={() => {
                setBlankDocTitle("");
                setBlankDocType("REPORT");
                setIsCreateBlankDocOpen(true);
            }} className="ml-1 inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground" title="Criar documento em branco">
                    <Plus className="h-4 w-4"/>
                  </button>)}
              </TabsList>
              {hasOverflow && (<TabOverflowMenu documents={overflowDocuments} onSelectDocument={handleSelectOverflowTab} onCreateBlankDocument={() => {
                setBlankDocTitle("");
                setBlankDocType("REPORT");
                setIsCreateBlankDocOpen(true);
            }}/>)}
            </div>
          </Tabs>
        </div>
      </div>

      <PageContentCardBody>
        <div className="h-full overflow-y-auto">
          <div className={cn("flex h-full w-full flex-col px-6 py-4", activeTabValue === "info" ? "mx-auto max-w-[1100px]" : null)}>
            {activeTabValue === "info" ? (<>
                <div className="space-y-6 p-1">
                  
                  <div className="space-y-3">
                    <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Paciente</h3>
                    <div className="rounded-lg border bg-card">
                      <div className="flex items-center justify-between p-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary shrink-0">
                            <User className="h-4 w-4"/>
                          </div>
                          <div className="min-w-0">
                            {consultation?.patient?.name ? (<>
                                <p className="text-sm font-medium truncate">{consultation.patient.name}</p>
                                <p className="text-xs text-muted-foreground">
                                  {consultation.patient.birthDate
                    ? `${calculateAge(consultation.patient.birthDate)} anos`
                    : "Idade não informada"}
                                </p>
                              </>) : (<p className="text-sm text-muted-foreground">Nenhum paciente vinculado</p>)}
                          </div>
                        </div>
                        {consultation?.patient?.name ? (!consultation.completedAt && (<Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground h-8 px-2.5 shrink-0" onClick={() => setShowPatientSelect(true)}>
                              <Pencil className="h-3 w-3"/>
                              Trocar
                            </Button>)) : (<Button variant="outline" size="sm" className="gap-1.5 shrink-0" onClick={() => setShowPatientSelect(true)}>
                            <UserPlus className="h-3.5 w-3.5"/>
                            Vincular
                          </Button>)}
                      </div>
                      {consultation?.patient && (<div className="border-t px-4 py-3 flex gap-2">
                          <Button variant="outline" size="sm" className="gap-1.5 flex-1 justify-center h-8 text-xs" onClick={async () => {
                    const patientId = consultation?.patient?.id;
                    if (!patientId)
                        return;
                    setIsPatientSummaryOpen(true);
                    setIsSummaryLoading(true);
                    setSummaryText(null);
                    try {
                        const fresh = await api.getPatient(patientId);
                        const currentSummary = fresh?.aiSummary || null;
                        if (currentSummary) {
                            setSummaryText(currentSummary);
                            setIsSummaryLoading(false);
                        }
                        else {
                            try {
                                const newSummary = await api.regeneratePatientSummary(patientId);
                                if (typeof newSummary === "string" && newSummary) {
                                    setSummaryText(newSummary);
                                }
                            }
                            catch {
                            }
                            setIsSummaryLoading(false);
                        }
                    }
                    catch {
                        setIsSummaryLoading(false);
                    }
                }}>
                            <Sparkles className="h-3.5 w-3.5"/>
                            Resumo clínico
                          </Button>
                          <Button variant="outline" size="sm" className="gap-1.5 flex-1 justify-center h-8 text-xs" onClick={() => setIsMedicalDataOpen(true)}>
                            <Heart className="h-3.5 w-3.5"/>
                            Dados médicos
                          </Button>
                        </div>)}
                    </div>
                  </div>

                  
                  <div className="space-y-3">
                    <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Consulta</h3>
                    <div className="rounded-lg border bg-card divide-y">
                      <div className="flex items-center gap-3 px-4 py-3">
                        <CalendarDays className="h-3.5 w-3.5 text-muted-foreground shrink-0"/>
                        <span className="text-xs text-muted-foreground w-14 shrink-0">Início</span>
                        <span className="text-sm">{formatDateTime(consultation?.startedAt) || <span className="text-muted-foreground">—</span>}</span>
                      </div>
                      <div className="flex items-center gap-3 px-4 py-3">
                        <Clock className="h-3.5 w-3.5 text-muted-foreground shrink-0"/>
                        <span className="text-xs text-muted-foreground w-14 shrink-0">Duração</span>
                        <span className="text-sm">{durationLabel || <span className="text-muted-foreground">—</span>}</span>
                      </div>
                    </div>
                  </div>

                  
                  {documents.length > 0 && (<div className="space-y-3">
                      <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Documentos gerados</h3>
                      <div className="flex flex-wrap gap-2">
                        {documents.map((d) => (<Badge key={d.id} variant="secondary" className="gap-1.5 px-2.5 py-1 text-xs font-normal cursor-pointer hover:bg-accent transition-colors" onClick={() => handleTabChange(d.id)}>
                            <FileText className="h-3 w-3"/>
                            {d.title}
                          </Badge>))}
                      </div>
                    </div>)}

                  
                  <div className="space-y-3">
                    <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Sistema</h3>
                    <div className="rounded-lg border bg-card divide-y">
                      <div className="flex items-center gap-3 px-4 py-3">
                        <Hash className="h-3.5 w-3.5 text-muted-foreground shrink-0"/>
                        <span className="text-xs text-muted-foreground w-14 shrink-0">ID</span>
                        <span className="text-xs font-mono text-muted-foreground truncate">{consultationId}</span>
                      </div>
                      <div className="flex items-center gap-3 px-4 py-3">
                        <Link2 className="h-3.5 w-3.5 text-muted-foreground shrink-0"/>
                        <span className="text-xs text-muted-foreground w-14 shrink-0">Link</span>
                        <span className="text-xs text-muted-foreground truncate flex-1">
                          {typeof window !== "undefined" ? window.location.href : ""}
                        </span>
                        <Button variant="outline" size="sm" className="h-7 px-2.5 text-xs shrink-0" onClick={handleCopyLink}>
                          <Copy className="h-3 w-3 mr-1"/>
                          Copiar
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>

                
                <Dialog open={isPatientSummaryOpen} onOpenChange={setIsPatientSummaryOpen}>
                  <DialogContent className="max-w-lg max-h-[80vh] !flex !flex-col gap-0 p-0 overflow-hidden">
                    <DialogHeader className="px-6 pt-6 pb-4 border-b shrink-0">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary shrink-0">
                          <Sparkles className="h-4 w-4"/>
                        </div>
                        <div className="flex-1">
                          <DialogTitle className="text-base">Resumo clínico</DialogTitle>
                          {consultation?.patient?.name && (<DialogDescription className="mt-0.5">
                              {consultation.patient.name}
                              {consultation.patient.birthDate && ` \u00B7 ${calculateAge(consultation.patient.birthDate)} anos`}
                            </DialogDescription>)}
                        </div>
                        {summaryText && !isSummaryLoading && (<Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" disabled={isSummaryLoading} onClick={async () => {
                    const patientId = consultation?.patient?.id;
                    if (!patientId)
                        return;
                    try {
                        const fresh = await api.getPatient(patientId);
                        const lastUpdate = fresh?.aiSummaryUpdatedAt ? new Date(fresh.aiSummaryUpdatedAt).getTime() : 0;
                        const hasNewCompletedConsultation = (fresh?.consultations || []).some((c: any) => c.completedAt && new Date(c.completedAt).getTime() > lastUpdate);
                        if (fresh?.aiSummary && !hasNewCompletedConsultation) {
                            toast.info('O resumo já está atualizado. Nenhuma consulta nova concluída desde a última atualização.');
                            return;
                        }
                        setIsSummaryLoading(true);
                        const newSummary = await api.regeneratePatientSummary(patientId);
                        if (typeof newSummary === "string" && newSummary) {
                            setSummaryText(newSummary);
                            toast.success('Resumo atualizado.');
                        }
                    }
                    catch {
                        toast.error('Erro ao gerar resumo.');
                    }
                    setIsSummaryLoading(false);
                }}>
                            <RefreshCw className="h-4 w-4"/>
                          </Button>)}
                      </div>
                    </DialogHeader>

                    <div className="flex-1 min-h-0 overflow-y-auto">
                      <div className="px-6 py-5">
                        {isSummaryLoading ? (<div className="flex flex-col items-center gap-3 py-10 text-muted-foreground">
                            <Loader2 className="h-6 w-6 animate-spin text-primary"/>
                            <span className="text-sm">Gerando resumo clínico...</span>
                          </div>) : summaryText ? (<div className="prose prose-sm dark:prose-invert max-w-none">
                            <ReactMarkdown components={{
                    h1: ({ children }) => <h1 className="text-lg font-bold mb-3 mt-5 first:mt-0">{children}</h1>,
                    h2: ({ children }) => <h2 className="text-base font-semibold mb-2 mt-4 first:mt-0">{children}</h2>,
                    h3: ({ children }) => <h3 className="text-sm font-semibold mb-2 mt-3 first:mt-0">{children}</h3>,
                    p: ({ children }) => <p className="mb-2.5 leading-relaxed text-sm">{children}</p>,
                    ul: ({ children }) => <ul className="mb-2.5 ml-4 space-y-1">{children}</ul>,
                    ol: ({ children }) => <ol className="mb-2.5 ml-4 space-y-1">{children}</ol>,
                    li: ({ children }) => <li className="leading-relaxed text-sm">{children}</li>,
                    strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                    hr: () => <hr className="my-4 border-border"/>,
                }}>{summaryText}</ReactMarkdown>
                          </div>) : (<div className="flex flex-col items-center py-10 text-center space-y-3">
                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                              <Sparkles className="h-5 w-5 text-muted-foreground"/>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              Paciente sem consultas finalizadas.
                            </p>
                          </div>)}
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>

                
                <Dialog open={isMedicalDataOpen} onOpenChange={setIsMedicalDataOpen}>
                  <DialogContent className="max-w-lg max-h-[80vh] flex flex-col gap-0 p-0">
                    <DialogHeader className="px-6 pt-6 pb-4 border-b shrink-0">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary shrink-0">
                          <Heart className="h-4 w-4"/>
                        </div>
                        <div>
                          <DialogTitle className="text-base">Dados médicos</DialogTitle>
                          {consultation?.patient?.name && (<DialogDescription className="mt-0.5">
                              {consultation.patient.name}
                            </DialogDescription>)}
                        </div>
                      </div>
                    </DialogHeader>

                    <ScrollArea className="flex-1 min-h-0">
                      <div className="px-6 py-5">
                        {(() => {
                const md = (consultation?.patient?.medicalData ?? {}) as any;
                const genderLabel = md.biologicalGender === 'male' ? 'Masculino' : md.biologicalGender === 'female' ? 'Feminino' : md.biologicalGender === 'intersex' ? 'Intersexo' : undefined;
                const quickInfo = [
                    { label: "Sexo biológico", value: genderLabel },
                    { label: "Tipo sanguíneo", value: md.bloodType },
                ].filter((i) => i.value);
                const listSections: {
                    title: string;
                    value: string[] | undefined;
                }[] = [
                    { title: "Alergias", value: md.allergies },
                    { title: "Diagnósticos ativos", value: md.activeDiagnoses },
                    { title: "Medicamentos ativos", value: md.activeMedications },
                ];
                const textSections: {
                    title: string;
                    value: string | undefined;
                }[] = [
                    { title: "Histórico pessoal", value: md.personalHistory },
                    { title: "Histórico familiar", value: md.familyHistory },
                    { title: "Histórico cirúrgico", value: md.surgicalHistory },
                    { title: "Observações", value: md.observations },
                ];
                const populatedLists = listSections.filter((s) => s.value && s.value.length > 0);
                const populatedTexts = textSections.filter((s) => typeof s.value === 'string' && s.value.trim().length > 0);
                const hasData = quickInfo.length > 0 || populatedLists.length > 0 || populatedTexts.length > 0;
                if (!hasData) {
                    return (<div className="flex flex-col items-center py-10 text-center space-y-3">
                                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                                  <Heart className="h-5 w-5 text-muted-foreground"/>
                                </div>
                                <p className="text-sm text-muted-foreground">Nenhum dado médico cadastrado.</p>
                              </div>);
                }
                return (<div className="space-y-5">
                              
                              {quickInfo.length > 0 && (<div className="grid grid-cols-2 gap-3">
                                  {quickInfo.map((item) => (<div key={item.label} className="rounded-lg border bg-muted/30 p-3">
                                      <p className="text-xs text-muted-foreground mb-1">{item.label}</p>
                                      <p className="text-sm font-medium">{item.value}</p>
                                    </div>))}
                                </div>)}

                              
                              {populatedLists.map((s) => (<div key={s.title}>
                                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">{s.title}</p>
                                  <div className="flex flex-wrap gap-1.5">
                                    {s.value!.map((item, i) => (<Badge key={i} variant="secondary" className="font-normal text-xs px-2.5 py-1">
                                        {item}
                                      </Badge>))}
                                  </div>
                                </div>))}

                              
                              {populatedTexts.map((s) => (<div key={s.title}>
                                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">{s.title}</p>
                                  <p className="text-sm leading-relaxed">{s.value}</p>
                                </div>))}
                            </div>);
            })()}
                      </div>
                    </ScrollArea>
                  </DialogContent>
                </Dialog>
              </>) : activeTabValue === "consultation" ? (<div className="flex h-full flex-col gap-3 overflow-visible">
                  <div className="grid flex-1 min-h-0 grid-cols-1 gap-[6px] md:grid-cols-2 overflow-visible">
                    
                    <Card className="flex min-h-0 flex-col overflow-visible">
                      <CardContent className="flex min-h-0 flex-1 flex-col gap-3 p-4 overflow-visible">
                        <div className="flex items-center justify-between">
                          <h2 className="text-sm font-semibold">Informações relevantes</h2>
                        </div>

                        <input ref={relevantFilesInputRef} type="file" accept="application/pdf,image/*" multiple className="hidden" onChange={(e) => {
                const files = Array.from(e.target.files || []);
                handleAddRelevantFiles(files);
                if (relevantFilesInputRef.current)
                    relevantFilesInputRef.current.value = "";
            }}/>

                        <div className={cn("flex min-h-0 flex-1 flex-col rounded-lg border bg-muted/10", isRelevantDragging ? "border-primary" : "border-dashed")} onDragOver={(e) => {
                e.preventDefault();
                setIsRelevantDragging(true);
            }} onDragLeave={() => setIsRelevantDragging(false)} onDrop={(e) => {
                e.preventDefault();
                setIsRelevantDragging(false);
                const files = Array.from(e.dataTransfer.files || []);
                handleAddRelevantFiles(files);
            }}>
                          
                          {savedRelevantFiles.length > 0 && (<div className="border-b">
                              <div className="flex items-center justify-between px-3 py-2">
                                <button onClick={() => setIsFilesDropdownOpen(!isFilesDropdownOpen)} className="flex flex-1 items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
                                  {isFilesDropdownOpen ? (<ChevronDown className="h-4 w-4"/>) : (<ChevronRight className="h-4 w-4"/>)}
                                  <FileText className="h-4 w-4"/>
                                  <span>Documentos processados ({savedRelevantFiles.length})</span>
                                </button>
                                <Button type="button" variant="ghost" size="sm" className="h-7 gap-1.5 px-2" onClick={() => relevantFilesInputRef.current?.click()}>
                                  <Upload className="h-3.5 w-3.5"/>
                                  <span className="text-xs">Adicionar</span>
                                </Button>
                              </div>

                              
                              {isFilesDropdownOpen && (<div className="border-t bg-muted/50 px-3 py-2">
                                  <div className="flex flex-col gap-1.5">
                                    {savedRelevantFiles.map((file) => (<div key={file.id} className="flex items-center gap-2 rounded-md border bg-background px-2 py-1.5 text-xs">
                                        <CheckCircle2 className="h-3 w-3 flex-shrink-0 text-green-500"/>
                                        <span className="flex-1 truncate font-medium">{file.name}</span>
                                        <span className="flex-shrink-0 text-[10px] text-muted-foreground">
                                          {new Date(file.uploadedAt).toLocaleDateString('pt-BR', {
                            day: '2-digit',
                            month: 'short',
                        })}
                                        </span>
                                        <button onClick={() => handleDeleteSavedFile(file.id)} className="flex-shrink-0 rounded p-0.5 text-muted-foreground hover:text-destructive" title="Remover arquivo">
                                          <XCircle className="h-3.5 w-3.5"/>
                                        </button>
                                      </div>))}
                                  </div>
                                </div>)}
                            </div>)}

                          
                          {savedRelevantFiles.length === 0 && (<Button type="button" variant="ghost" className="w-full justify-center gap-2 rounded-none border-b bg-transparent py-3" onClick={() => relevantFilesInputRef.current?.click()}>
                              <Upload className="h-4 w-4"/>
                              Adicionar arquivos
                            </Button>)}

                          
                          {(pendingProcessCount > 0 || isProcessingBatch) && (<div className="border-b bg-amber-50 dark:bg-amber-950/20 px-3 py-2">
                              <div className="flex items-center gap-2 text-sm">
                                <Loader2 className="h-4 w-4 animate-spin text-amber-600"/>
                                <span className="text-amber-700 dark:text-amber-400">
                                  {pendingProcessCount > 0
                    ? `Aguardando processamento... (${pendingProcessCount} ${pendingProcessCount === 1 ? 'arquivo' : 'arquivos'})`
                    : 'Processando arquivos...'}
                                </span>
                              </div>
                            </div>)}

                          
                          {relevantFiles.length > 0 && (<div className="border-b bg-background/50 px-3 py-2">
                              <div className="flex flex-wrap gap-2">
                                {relevantFiles.map((f, idx) => {
                    const fileKey = `${f.name}-${f.size}-${f.lastModified}`;
                    const fileState = processingFiles.get(fileKey);
                    const status = fileState?.status || 'pending';
                    return (<div key={`${f.name}-${f.size}-${idx}`} className="inline-flex items-center gap-2 rounded-md border bg-background px-2 py-1 text-xs">
                                      <span className="max-w-[180px] truncate">{f.name}</span>
                                      
                                      {status === 'pending' && (<AlertCircle className="h-3 w-3 text-muted-foreground"/>)}
                                      {status === 'processing' && (<Loader2 className="h-3 w-3 animate-spin text-blue-500"/>)}
                                      {status === 'completed' && (<CheckCircle2 className="h-3 w-3 text-green-500"/>)}
                                      {status === 'error' && (<button onClick={() => retryFileProcessing(fileKey)} className="group inline-flex items-center gap-1" title={`Erro: ${fileState?.error || 'Desconhecido'}. Clique para tentar novamente.`}>
                                          <XCircle className="h-3 w-3 text-red-500 group-hover:text-red-600"/>
                                          <span className="text-[10px] text-red-500 group-hover:underline">Tentar novamente</span>
                                        </button>)}
                                      
                                      {status !== 'error' && (<button onClick={() => handleCancelPendingFile(fileKey)} className="text-muted-foreground hover:text-destructive" title={status === 'pending' ? "Cancelar upload" : "Remover"}>
                                          <span className="text-[10px]">×</span>
                                        </button>)}
                                    </div>);
                })}
                              </div>
                            </div>)}

                          <div className="consultation-relevant-info relative min-h-0 flex-1 overflow-hidden">
                            <div className="h-full w-full overflow-y-auto overflow-x-hidden">
                              <TiptapMarkdownEditor markdown={relevantInfo} revision={relevantInfoRevision} editable={true} onMarkdownChange={handleRelevantInfoChange} className="h-full min-h-0 flex-1" compact={true}/>
                            </div>

                            {!relevantInfo.trim() && !relevantFiles.length ? (<div className="pointer-events-none absolute inset-0 p-3 flex flex-col items-center justify-center">
                                <p className="text-lg font-semibold text-muted-foreground text-center">
                                  {relevantPlaceholderTitle}
                                </p>
                                <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground text-center">
                                  {relevantPlaceholderText}
                                </p>
                              </div>) : null}
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    
                    <Card className="flex min-h-0 flex-col overflow-hidden">
                      <CardContent className="flex min-h-0 flex-1 flex-col gap-3 p-4">
                        <div className="flex items-center justify-between gap-3">
                          <h2 className="text-sm font-semibold">Transcrição</h2>
                          <div className="flex items-center gap-2 text-xs font-medium">
                            {isRecording && !isPaused && (<div className="flex items-center gap-1.5 rounded-full bg-red-500/10 px-2 py-0.5 text-red-600 transition-all animate-in fade-in slide-in-from-right-1">
                                <span className="relative flex h-2 w-2">
                                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75"></span>
                                  <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500"></span>
                                </span>
                                <span className="text-[10px] font-bold tracking-wider">GRAVANDO</span>
                              </div>)}
                            {isRecording && isPaused && (<div className="flex items-center gap-1.5 rounded-full bg-amber-500/10 px-2 py-0.5 text-amber-600 transition-all animate-in fade-in slide-in-from-right-1">
                                <Pause className="h-3 w-3"/>
                                <span className="text-[10px] font-bold tracking-wider">PAUSADO</span>
                              </div>)}
                            {isProcessing && (<div className="flex items-center gap-1.5 text-muted-foreground animate-in fade-in">
                                <div className="h-3 w-3 animate-spin rounded-full border-2 border-primary/30 border-t-primary"/>
                                <span>Processando…</span>
                              </div>)}
                            {!isRecording && !isProcessing && (<span className="text-muted-foreground transition-all animate-in fade-in">
                                Pronto para iniciar
                              </span>)}
                          </div>
                        </div>

                        <TranscriptionText text={transcription} placeholder="Inicie a gravação da consulta ou faça o upload do áudio." className={cn("min-h-0 flex-1 overflow-auto transition-all duration-500", isRecording && !isPaused && "ring-1 ring-red-500/30 border-red-500/20 shadow-[0_0_15px_-5px_rgba(239,68,68,0.1)]", isRecording && isPaused && "ring-1 ring-amber-500/30 border-amber-500/20")}/>
                      </CardContent>
                    </Card>
                  </div>

                  
                  <div className="sticky bottom-0 z-10 rounded-xl border bg-card/95 p-3 backdrop-blur">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-2">
                        <input ref={fileInputRef} type="file" accept="audio/*,.mp3,.wav,.webm,.ogg,.m4a,.aac" className="hidden" onChange={handleAudioSelect}/>
                        <Button variant="outline" size="sm" disabled={isUploadingAudio || isRecording} onClick={() => fileInputRef.current?.click()} className="gap-2">
                          <Upload className="h-4 w-4"/>
                          Adicionar áudio
                        </Button>
                        {uploadedFile && (<div className="flex items-center gap-2">
                            <span className="max-w-[180px] truncate text-xs text-muted-foreground">
                              {uploadedFile.name}
                            </span>
                            <Button size="sm" disabled={isUploadingAudio} onClick={processAudioUpload} className="gap-2">
                              {isUploadingAudio ? uploadProgress || "Processando…" : "Transcrever"}
                            </Button>
                            <Button variant="ghost" size="sm" onClick={clearUploadedFile} disabled={isUploadingAudio}>
                              Limpar
                            </Button>
                          </div>)}
                      </div>

                      <div className="flex items-center justify-end gap-2">
                        
                        <div className="hidden items-center gap-1 pr-1 sm:flex">
                          <div className="flex items-center justify-end gap-[2px] h-4 w-16">
                            {[...Array(8)].map((_, i) => (<div key={i} className={cn("w-[2px] rounded-full transition-all duration-150", isRecording && !isPaused ? "bg-primary" : "bg-muted-foreground/30")} style={{
                    height: isRecording && !isPaused
                        ? `${Math.max(15, Math.min(100, (audioLevel * (0.3 + (Math.sin(i * 1.5) + 1) * 0.35))))}%`
                        : "15%"
                }}/>))}
                          </div>
                        </div>

                        
                        <div className="flex items-center gap-2 rounded-lg border bg-muted/30 px-3 size-sm">
                          <Button variant="ghost" size="icon" className="h-7 w-7" disabled={!isRecording || isProcessing} onClick={() => (isPaused ? resumeRecording() : pauseRecording())} aria-label={isPaused ? "Retomar" : "Pausar"}>
                            {isPaused ? <Play className="h-4 w-4"/> : <Pause className="h-4 w-4"/>}
                          </Button>
                          <span className="font-mono text-sm">
                            {formatTimer(totalAudioSeconds)}
                          </span>
                        </div>

                        
                        {!isRecording ? (<DropdownMenu open={isRecordingModeMenuOpen} onOpenChange={setIsRecordingModeMenuOpen}>
                            <div className="relative" onMouseEnter={openRecordingModeMenu} onMouseLeave={scheduleCloseRecordingModeMenu}>
                              <DropdownMenuTrigger asChild>
                                <Button onClick={async () => {
                    try {
                        await ensureConsultationStarted(async () => {
                            await startRecording({
                                includeScreenShare: recordingMode === "teleconsultation",
                            });
                        });
                    }
                    catch {
                        toast.error("Não foi possível iniciar a gravação");
                    }
                }} disabled={isProcessing} className="group relative gap-2 transition-all active:scale-95" size="sm">
                                  <span className="relative flex h-2 w-2">
                                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-0 group-hover:opacity-75"></span>
                                    <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500"></span>
                                  </span>
                                  Gravar
                                  <ChevronDown className="h-4 w-4 text-muted-foreground"/>
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" side="top" sideOffset={8} className="w-56" onMouseEnter={openRecordingModeMenu} onMouseLeave={scheduleCloseRecordingModeMenu}>
                                <DropdownMenuRadioGroup value={recordingMode} onValueChange={(value) => {
                    const nextMode = value === "teleconsultation" ? "teleconsultation" : "in_person";
                    handleRecordingModeChange(nextMode);
                    setIsRecordingModeMenuOpen(false);
                }}>
                                  <DropdownMenuRadioItem value="in_person">Consulta presencial</DropdownMenuRadioItem>
                                  <DropdownMenuRadioItem value="teleconsultation">Teleconsulta</DropdownMenuRadioItem>
                                </DropdownMenuRadioGroup>
                              </DropdownMenuContent>
                            </div>
                          </DropdownMenu>) : (<Button variant="destructive" size="sm" onClick={handleStopRecording} disabled={isProcessing} className="gap-2 transition-all active:scale-95 animate-in fade-in zoom-in-95 duration-200">
                            <Square className="h-4 w-4"/>
                            Encerrar
                          </Button>)}

                        
                        <MicrophoneDropdownMenu value={selectedMicId} onChange={setSelectedMicId}>
                          <Button variant="outline" size="sm" aria-label="Configurar microfone" className="transition-transform active:rotate-45 w-8">
                            <Settings2 className="h-4 w-4"/>
                          </Button>
                        </MicrophoneDropdownMenu>

                        
                        <AnimatedAIButton variant="teal" size="sm" showIcon={false} className="group relative gap-2 overflow-hidden font-semibold shadow-lg shadow-primary/20 transition-all duration-300 hover:shadow-xl hover:shadow-primary/30 active:scale-95" onClick={() => setIsGenerateDocsOpen(true)}>
                          
                          <div className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 group-hover:translate-x-full"/>
                          
                          <Sparkles className="relative z-10 h-4 w-4 transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110"/>
                          <span className="relative z-10">Gerar documentos</span>
                        </AnimatedAIButton>
                      </div>
                    </div>
                  </div>
                </div>) : (() => {
            const activeDoc = documentsById.get(activeTabValue);
            const isActiveDocLoading = activeDoc?.isLoading === true;
            if (isActiveDocLoading) {
                const templateKey = activeDoc?.templateKey ?? '';
                const receivedChunk = hasReceivedFirstChunk[templateKey];
                if (!receivedChunk) {
                    return (<DocumentGenerationSkeleton templateName={activeDoc?.title}/>);
                }
                const streamingText = streamingContentByKey[templateKey];
                return (<StreamingDocumentPreview streamingText={streamingText ?? ''} onGenerateOtherDocuments={() => setIsGenerateDocsOpen(true)}/>);
            }
            const realDocumentId = activeDoc?.realId || activeTabValue;
            return (<DocumentEditor key={realDocumentId} documentId={realDocumentId} initialMarkdown={documentInitialMarkdown[realDocumentId]} documentType={activeDoc?.type} patientName={consultation?.patient?.name ?? undefined} consultationDate={consultation?.startedAt ?? undefined} onGenerateOtherDocuments={() => setIsGenerateDocsOpen(true)} onContentChange={triggerAlertsAnalysis}/>);
        })()}
            </div>
          </div>
        </PageContentCardBody>

      <PrintDocumentsModal open={isPrintOpen} onOpenChange={setIsPrintOpen} documents={documents} doctorName={consultation?.doctor?.name || user?.name} doctorCrm={user?.crm ?? undefined} doctorInfo={user ? {
            name: user.name,
            crm: user.crm || undefined,
            rqe: user.rqe || undefined,
            specialty: user.specialty || undefined,
            subSpecialty: user.subSpecialty || undefined,
            clinicName: user.clinicName || undefined,
            address: user.address || undefined,
            addressNumber: user.addressNumber || undefined,
            neighborhood: user.neighborhood || undefined,
            city: user.city || undefined,
            state: user.state || undefined,
            phone: user.phone || undefined,
        } : undefined} patient={consultation?.patient ?? null} consultationId={consultationId}/>

      
      <GenerateDocumentsModal open={isGenerateDocsOpen} onOpenChange={setIsGenerateDocsOpen} consultationId={consultationId} canGenerate={canGenerateDocuments} isRecording={isRecording} onRequestTranscription={requestIntermediateTranscription} onGenerated={async (selectedTemplates) => {
            const generationStartedAt = Date.now();
            const selectedTemplateKeys = new Set(selectedTemplates.map((t) => t.key));
            const loadingDocs: DocumentListItem[] = selectedTemplates.map((template) => ({
                id: `loading-${template.key}`,
                title: template.name,
                type: "OTHER",
                format: "MARKDOWN" as const,
                markdown: null,
                createdAt: new Date().toISOString(),
                isLoading: true,
                templateKey: template.key,
                generationStartedAt,
            }));
            setDocuments((prev) => {
                const filtered = prev.filter((d) => !selectedTemplateKeys.has(d.templateKey || ""));
                return [...filtered, ...loadingDocs];
            });
            const firstLoadingDocId = loadingDocs[0].id;
            const nextUrl = toUrlWithDocType(`/consultations/${consultationId}`, new URLSearchParams(searchParams?.toString() ?? ""), firstLoadingDocId);
            router.replace(nextUrl);
            let attempts = 0;
            const maxAttempts = 20;
            const pollInterval = setInterval(async () => {
                attempts++;
                try {
                    const docs = await api.getConsultationDocuments(consultationId);
                    const docsWithTemplateKey = docs.map((doc: any) => ({
                        ...doc,
                        templateKey: doc.content?.templateKey,
                    }));
                    setDocuments((prevDocs) => {
                        const loadings = prevDocs.filter((d) => d.isLoading);
                        const realDocs = prevDocs.filter((d) => !d.isLoading);
                        const updated = loadings.map((loading) => {
                            const realDoc = docsWithTemplateKey.find((d: any) => {
                                if (d.templateKey !== loading.templateKey)
                                    return false;
                                const docUpdatedAt = d.updatedAt ? new Date(d.updatedAt).getTime() : 0;
                                const docCreatedAt = d.createdAt ? new Date(d.createdAt).getTime() : 0;
                                const docTimestamp = Math.max(docUpdatedAt, docCreatedAt);
                                return docTimestamp >= (loading.generationStartedAt || 0);
                            });
                            if (realDoc) {
                                return {
                                    ...realDoc,
                                    id: loading.id,
                                    realId: realDoc.id,
                                    isLoading: false,
                                };
                            }
                            return loading;
                        });
                        const allDocs = [...realDocs, ...updated];
                        const hasLoadings = allDocs.some((d) => d.isLoading);
                        if (!hasLoadings || attempts >= maxAttempts) {
                            clearInterval(pollInterval);
                        }
                        return allDocs.sort((a, b) => {
                            const dateA = new Date(a.createdAt).getTime();
                            const dateB = new Date(b.createdAt).getTime();
                            return dateA - dateB;
                        });
                    });
                }
                catch (error) {
                    console.error("Error polling documents:", error);
                }
            }, 3000);
        }} onStreamChunk={(templateKey, chunk) => {
            setHasReceivedFirstChunk((prev) => {
                if (prev[templateKey])
                    return prev;
                return { ...prev, [templateKey]: true };
            });
            setStreamingContentByKey((prev) => ({
                ...prev,
                [templateKey]: (prev[templateKey] ?? '') + chunk,
            }));
        }} onDocumentReady={(templateKey, documentId, finalMarkdown) => {
            if (finalMarkdown) {
                setDocumentInitialMarkdown((prev) => ({ ...prev, [documentId]: finalMarkdown }));
            }
            setStreamingContentByKey((prev) => {
                const next = { ...prev };
                delete next[templateKey];
                return next;
            });
            setHasReceivedFirstChunk((prev) => {
                const next = { ...prev };
                delete next[templateKey];
                return next;
            });
            setDocuments((prev) => prev.map((d) => {
                if (d.templateKey === templateKey && d.isLoading) {
                    return { ...d, realId: documentId, isLoading: false };
                }
                return d;
            }));
            api.getDocument(documentId).then((doc) => {
                setDocuments((prev) => prev.map((d) => {
                    if (d.realId === documentId) {
                        return { ...d, title: doc.title || d.title, type: doc.type || d.type };
                    }
                    return d;
                }));
            }).catch(console.error);
        }}/>

      <Dialog open={isCreateBlankDocOpen} onOpenChange={(open) => {
            if (!isCreatingBlankDoc)
                setIsCreateBlankDocOpen(open);
        }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Criar documento em branco</DialogTitle>
            <DialogDescription>
              Crie um documento vazio para preencher manualmente.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Título</label>
              <Input placeholder="Ex: Evolução clínica" value={blankDocTitle} onChange={(e) => setBlankDocTitle(e.target.value)} onKeyDown={(e) => {
            if (e.key === "Enter" && blankDocTitle.trim())
                handleCreateBlankDoc();
        }} autoFocus maxLength={200}/>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Tipo</label>
              <Select value={blankDocType} onValueChange={setBlankDocType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="REPORT">Prontuário</SelectItem>
                  <SelectItem value="ANAMNESIS">Anamnese</SelectItem>
                  <SelectItem value="MEDICAL_REPORT">Laudo médico</SelectItem>
                  <SelectItem value="PRESCRIPTION">Prescrição</SelectItem>
                  <SelectItem value="EXAM_REQUEST">Pedido de Exames</SelectItem>
                  <SelectItem value="REFERRAL">Encaminhamento</SelectItem>
                  <SelectItem value="COUNTER_REFERRAL">Contra-referência</SelectItem>
                  <SelectItem value="CERTIFICATE">Atestado</SelectItem>
                  <SelectItem value="ATTENDANCE_DECLARATION">Declaração de comparecimento</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateBlankDocOpen(false)} disabled={isCreatingBlankDoc}>
              Cancelar
            </Button>
            <Button onClick={handleCreateBlankDoc} disabled={!blankDocTitle.trim() || isCreatingBlankDoc} className="gap-2">
              {isCreatingBlankDoc && <Loader2 className="h-4 w-4 animate-spin"/>}
              Criar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isExitDialogOpen} onOpenChange={setIsExitDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Encerrar consulta?</DialogTitle>
            <DialogDescription>
              Esta consulta ainda não foi finalizada. Deseja encerrá-la antes de sair?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col gap-2 sm:flex-row">
            <Button variant="outline" onClick={handleExitWithoutFinishing} className="w-full sm:w-auto">
              Sair sem finalizar
            </Button>
            <Button onClick={async () => {
            setIsExitDialogOpen(false);
            await handleFinish();
        }} disabled={isFinishing} className="w-full sm:w-auto gap-2">
              <FileText className="h-4 w-4"/>
              Finalizar e sair
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ChatBubble consultationId={consultationId}/>

      <PatientSelectModal open={showPatientSelect} onOpenChange={setShowPatientSelect} onSelect={handleLinkPatient}/>
    </>);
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
