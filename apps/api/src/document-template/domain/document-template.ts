export type DocumentTemplateEntity = {
    id: string;
    userId: string;
    key: string;
    name: string;
    description: string | null;
    prompt: string;
    isActive: boolean;
    isSystem: boolean;
    usageCount: number;
    createdAt: Date;
    updatedAt: Date;
};
