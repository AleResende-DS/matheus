import type { TemplateId } from "./template-preferences";
export interface TemplatePreferencesRepository {
    getFavoriteTemplateIds(): TemplateId[];
    setFavoriteTemplateIds(templateIds: TemplateId[]): void;
    toggleFavoriteTemplateId(templateId: TemplateId): TemplateId[];
    isFavoriteTemplateId(templateId: TemplateId): boolean;
    getRememberChoice(): boolean;
    setRememberChoice(remember: boolean): void;
    getRememberedTemplateIds(): TemplateId[];
    setRememberedTemplateIds(templateIds: TemplateId[]): void;
    clearRememberedTemplateIds(): void;
}
