"use client";
import { useMemo } from "react";
import { useAuth } from "@/contexts/auth-context";
import { LocalStorageTemplatePreferencesRepository } from "@/lib/document-templates/infrastructure/local-storage-template-preferences.repository";
export function useTemplatePreferences() {
    const { user } = useAuth();
    const userId = user?.id || "anonymous";
    return useMemo(() => new LocalStorageTemplatePreferencesRepository(userId), [userId]);
}
