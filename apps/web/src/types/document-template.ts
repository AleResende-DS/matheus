export interface DocumentTemplate {
    id: string;
    key: string;
    name: string;
    description: string | null;
    prompt: string;
    isActive: boolean;
    isSystem: boolean;
    usageCount: number;
    createdAt: string;
    updatedAt: string;
}
export interface CreateTemplateDto {
    name: string;
    description?: string;
    prompt: string;
    isActive?: boolean;
}
export interface UpdateTemplateDto {
    name?: string;
    description?: string;
    prompt?: string;
    isActive?: boolean;
}
export interface DuplicateTemplateDto {
    name?: string;
}
export interface ListTemplatesParams {
    search?: string;
    type?: 'all' | 'system' | 'custom';
    status?: 'all' | 'active' | 'inactive';
}
