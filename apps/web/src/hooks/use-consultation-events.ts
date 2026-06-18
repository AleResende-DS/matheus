"use client";
import { useEffect, useRef } from "react";
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333";
interface RelevantFileData {
    id: string;
    name: string;
    size: number;
    extractedText: string;
    status: string;
    uploadedAt: string;
    relevantInfo: string;
}
interface ConsultationEventHandlers {
    onTranscriptionUpdated?: (transcriptionText: string) => void;
    onRelevantFileProcessed?: (file: RelevantFileData) => void;
}
export function useConsultationEvents(consultationId: string, handlers: ConsultationEventHandlers) {
    const handlersRef = useRef(handlers);
    handlersRef.current = handlers;
    useEffect(() => {
        if (!consultationId)
            return;
        let eventSource: EventSource | null = null;
        let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
        let unmounted = false;
        const connect = () => {
            if (unmounted)
                return;
            eventSource = new EventSource(`${API_URL}/api/consultations/${consultationId}/events`, { withCredentials: true });
            eventSource.onmessage = (e) => {
                try {
                    const event = JSON.parse(e.data as string) as {
                        type: string;
                        data?: unknown;
                    };
                    if (event.type === "transcription_updated" && event.data) {
                        const { transcriptionText } = event.data as {
                            transcriptionText: string;
                        };
                        handlersRef.current.onTranscriptionUpdated?.(transcriptionText);
                    }
                    else if (event.type === "relevant_file_processed" && event.data) {
                        handlersRef.current.onRelevantFileProcessed?.(event.data as RelevantFileData);
                    }
                }
                catch {
                }
            };
            eventSource.onerror = () => {
                eventSource?.close();
                eventSource = null;
                if (!unmounted) {
                    reconnectTimer = setTimeout(connect, 5000);
                }
            };
        };
        connect();
        return () => {
            unmounted = true;
            if (reconnectTimer)
                clearTimeout(reconnectTimer);
            eventSource?.close();
        };
    }, [consultationId]);
}
