import type { TemplateId } from "../domain/template-preferences";
import type { TemplatePreferencesRepository } from "../domain/template-preferences.repository";
const FAVORITES_KEY_PREFIX = "yourbrand:document-templates:favorites:";
const REMEMBER_CHOICE_KEY_PREFIX = "yourbrand:generate-documents:remember-selection:";
const REMEMBERED_SELECTION_KEY_PREFIX = "yourbrand:generate-documents:selected-template-ids:";
function uniqStrings(values: unknown): string[] {
    if (!Array.isArray(values))
        return [];
    const set = new Set<string>();
    values.forEach((v) => {
        if (typeof v === "string" && v.trim())
            set.add(v);
    });
    return Array.from(set);
}
function parseJsonArrayOfStrings(raw: string | null): string[] {
    if (!raw)
        return [];
    try {
        const parsed = JSON.parse(raw) as unknown;
        return uniqStrings(parsed);
    }
    catch {
        return [];
    }
}
function normalizeUserId(userId: string | null | undefined): string {
    const normalized = (userId || "").trim();
    return normalized || "anonymous";
}
export class LocalStorageTemplatePreferencesRepository implements TemplatePreferencesRepository {
    private readonly favoritesKey: string;
    private readonly rememberChoiceKey: string;
    private readonly rememberedSelectionKey: string;
    constructor(userId: string | null | undefined) {
        const safeUserId = normalizeUserId(userId);
        this.favoritesKey = `${FAVORITES_KEY_PREFIX}${safeUserId}`;
        this.rememberChoiceKey = `${REMEMBER_CHOICE_KEY_PREFIX}${safeUserId}`;
        this.rememberedSelectionKey = `${REMEMBERED_SELECTION_KEY_PREFIX}${safeUserId}`;
    }
    private canUseStorage(): boolean {
        return typeof window !== "undefined" && typeof localStorage !== "undefined";
    }
    getFavoriteTemplateIds(): TemplateId[] {
        if (!this.canUseStorage())
            return [];
        const ids = parseJsonArrayOfStrings(localStorage.getItem(this.favoritesKey));
        return ids.sort((a, b) => a.localeCompare(b));
    }
    setFavoriteTemplateIds(templateIds: TemplateId[]): void {
        if (!this.canUseStorage())
            return;
        const ids = uniqStrings(templateIds).sort((a, b) => a.localeCompare(b));
        localStorage.setItem(this.favoritesKey, JSON.stringify(ids));
    }
    toggleFavoriteTemplateId(templateId: TemplateId): TemplateId[] {
        if (!this.canUseStorage())
            return [];
        const id = String(templateId || "").trim();
        if (!id)
            return this.getFavoriteTemplateIds();
        const current = new Set(this.getFavoriteTemplateIds());
        if (current.has(id))
            current.delete(id);
        else
            current.add(id);
        const next = Array.from(current).sort((a, b) => a.localeCompare(b));
        localStorage.setItem(this.favoritesKey, JSON.stringify(next));
        return next;
    }
    isFavoriteTemplateId(templateId: TemplateId): boolean {
        const id = String(templateId || "").trim();
        if (!id)
            return false;
        return this.getFavoriteTemplateIds().includes(id);
    }
    getRememberChoice(): boolean {
        if (!this.canUseStorage())
            return false;
        const raw = localStorage.getItem(this.rememberChoiceKey);
        return raw === "1" || raw === "true";
    }
    setRememberChoice(remember: boolean): void {
        if (!this.canUseStorage())
            return;
        if (remember)
            localStorage.setItem(this.rememberChoiceKey, "1");
        else
            localStorage.setItem(this.rememberChoiceKey, "0");
    }
    getRememberedTemplateIds(): TemplateId[] {
        if (!this.canUseStorage())
            return [];
        const ids = parseJsonArrayOfStrings(localStorage.getItem(this.rememberedSelectionKey));
        return ids.sort((a, b) => a.localeCompare(b));
    }
    setRememberedTemplateIds(templateIds: TemplateId[]): void {
        if (!this.canUseStorage())
            return;
        const ids = uniqStrings(templateIds).sort((a, b) => a.localeCompare(b));
        localStorage.setItem(this.rememberedSelectionKey, JSON.stringify(ids));
    }
    clearRememberedTemplateIds(): void {
        if (!this.canUseStorage())
            return;
        localStorage.removeItem(this.rememberedSelectionKey);
    }
}
