"use client";
import { useState, useRef, useCallback, useEffect } from "react";
import { api } from "@/lib/api";
export type AlertLevel = 'critical' | 'high' | 'medium' | 'low';
export interface DocumentAlert {
    id: string;
    level: AlertLevel;
    title: string;
    description: string;
    suggestion: string;
    dismissed: boolean;
}
export interface DocumentAlertsEntry {
    alerts: DocumentAlert[];
    generatedAt: string;
}
export interface DocumentAlertsResult {
    byDocument: Record<string, DocumentAlertsEntry>;
    lastAnalyzedAt: string;
}
interface UseDocumentAlertsOptions {
    consultationId: string;
    initialAlerts?: DocumentAlertsResult | null;
    enabled?: boolean;
    debounceMs?: number;
    maxRetries?: number;
    onAnalysisComplete?: (alerts: DocumentAlertsResult) => void;
    onError?: (error: string) => void;
}
interface UseDocumentAlertsReturn {
    alerts: DocumentAlertsResult | null;
    isAnalyzing: boolean;
    error: string | null;
    triggerAnalysis: (debounceOverride?: number) => void;
    dismissAlert: (documentId: string, alertId: string) => Promise<void>;
    getDocumentAlerts: (documentId: string) => DocumentAlert[];
    getHighestAlertLevel: (documentId: string) => AlertLevel | null;
    hasActiveAlerts: (documentId: string) => boolean;
    setAlerts: (alerts: DocumentAlertsResult | null) => void;
}
const ALERT_LEVEL_PRIORITY: Record<AlertLevel, number> = {
    critical: 0,
    high: 1,
    medium: 2,
    low: 3,
};
export function useDocumentAlerts({ consultationId, initialAlerts = null, enabled = true, debounceMs = 7000, maxRetries = 3, onAnalysisComplete, onError, }: UseDocumentAlertsOptions): UseDocumentAlertsReturn {
    const [alerts, setAlerts] = useState<DocumentAlertsResult | null>(initialAlerts);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
    const retryTimerRef = useRef<NodeJS.Timeout | null>(null);
    const retryCountRef = useRef(0);
    const isMountedRef = useRef(true);
    useEffect(() => {
        if (initialAlerts) {
            setAlerts(initialAlerts);
        }
    }, [initialAlerts]);
    useEffect(() => {
        isMountedRef.current = true;
        return () => {
            isMountedRef.current = false;
            if (debounceTimerRef.current) {
                clearTimeout(debounceTimerRef.current);
            }
            if (retryTimerRef.current) {
                clearTimeout(retryTimerRef.current);
            }
        };
    }, []);
    const fetchAlerts = useCallback(async () => {
        if (!enabled || !consultationId)
            return;
        setIsAnalyzing(true);
        setError(null);
        try {
            const result = await api.analyzeDocumentAlerts(consultationId);
            if (!isMountedRef.current)
                return;
            setAlerts(result.alerts);
            retryCountRef.current = 0;
            onAnalysisComplete?.(result.alerts);
        }
        catch (err: any) {
            if (!isMountedRef.current)
                return;
            const message = err?.message || "Erro ao analisar documentos";
            if (retryCountRef.current < maxRetries) {
                retryCountRef.current++;
                console.warn(`Document alerts analysis failed, retrying (${retryCountRef.current}/${maxRetries})...`);
                const backoffMs = Math.pow(2, retryCountRef.current) * 1000;
                retryTimerRef.current = setTimeout(() => {
                    if (isMountedRef.current) {
                        fetchAlerts();
                    }
                }, backoffMs);
            }
            else {
                setError(message);
                onError?.(message);
                console.error("Document alerts analysis failed after max retries:", message);
            }
        }
        finally {
            if (isMountedRef.current) {
                setIsAnalyzing(false);
            }
        }
    }, [consultationId, enabled, maxRetries, onAnalysisComplete, onError]);
    const triggerAnalysis = useCallback((debounceOverride?: number) => {
        if (!enabled)
            return;
        if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
        }
        const delay = debounceOverride ?? debounceMs;
        debounceTimerRef.current = setTimeout(() => {
            retryCountRef.current = 0;
            fetchAlerts();
        }, delay);
    }, [enabled, debounceMs, fetchAlerts]);
    const dismissAlert = useCallback(async (documentId: string, alertId: string) => {
        if (!consultationId)
            return;
        try {
            await api.dismissDocumentAlert(consultationId, documentId, alertId);
            setAlerts((prev) => {
                if (!prev)
                    return prev;
                const updated = { ...prev };
                const docAlerts = updated.byDocument[documentId];
                if (docAlerts) {
                    updated.byDocument[documentId] = {
                        ...docAlerts,
                        alerts: docAlerts.alerts.map((alert) => alert.id === alertId ? { ...alert, dismissed: true } : alert),
                    };
                }
                return updated;
            });
        }
        catch (err: any) {
            console.error("Failed to dismiss alert:", err);
            throw err;
        }
    }, [consultationId]);
    const getDocumentAlerts = useCallback((documentId: string): DocumentAlert[] => {
        if (!alerts)
            return [];
        const docAlerts = alerts.byDocument[documentId];
        if (!docAlerts)
            return [];
        return docAlerts.alerts.filter((alert) => !alert.dismissed);
    }, [alerts]);
    const getHighestAlertLevel = useCallback((documentId: string): AlertLevel | null => {
        const activeAlerts = getDocumentAlerts(documentId);
        if (activeAlerts.length === 0)
            return null;
        let highestLevel: AlertLevel | null = null;
        let highestPriority = Infinity;
        for (const alert of activeAlerts) {
            const priority = ALERT_LEVEL_PRIORITY[alert.level];
            if (priority < highestPriority) {
                highestPriority = priority;
                highestLevel = alert.level;
            }
        }
        return highestLevel;
    }, [getDocumentAlerts]);
    const hasActiveAlerts = useCallback((documentId: string): boolean => {
        return getDocumentAlerts(documentId).length > 0;
    }, [getDocumentAlerts]);
    return {
        alerts,
        isAnalyzing,
        error,
        triggerAnalysis,
        dismissAlert,
        getDocumentAlerts,
        getHighestAlertLevel,
        hasActiveAlerts,
        setAlerts,
    };
}
