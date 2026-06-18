export type TemplateId = string;
export type TemplatePreferencesSnapshot = {
    favoriteTemplateIds: TemplateId[];
    rememberSelection: boolean;
    rememberedTemplateIds: TemplateId[];
};
