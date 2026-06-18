import { DocumentTemplateEntity } from '../../domain/document-template';
export type ListDocumentTemplatesInput = {
    userId: string;
    search?: string | null;
    onlyActive?: boolean;
    isSystem?: boolean | null;
};
export type CreateDocumentTemplateInput = {
    userId: string;
    key: string;
    name: string;
    description?: string | null;
    prompt: string;
    isActive?: boolean;
    isSystem?: boolean;
};
export type UpdateDocumentTemplateInput = {
    name?: string;
    description?: string | null;
    prompt?: string;
    isActive?: boolean;
};
export interface DocumentTemplateRepository {
    ensureDefaultTemplates(userId: string): Promise<void>;
    list(input: ListDocumentTemplatesInput): Promise<DocumentTemplateEntity[]>;
    findById(id: string, userId: string): Promise<DocumentTemplateEntity | null>;
    create(input: CreateDocumentTemplateInput): Promise<DocumentTemplateEntity>;
    update(id: string, userId: string, input: UpdateDocumentTemplateInput): Promise<DocumentTemplateEntity>;
    delete(id: string, userId: string): Promise<void>;
    toggleActive(id: string, userId: string, isActive: boolean): Promise<DocumentTemplateEntity>;
    duplicate(sourceId: string, userId: string, input: CreateDocumentTemplateInput): Promise<DocumentTemplateEntity>;
    incrementUsage(input: {
        id: string;
        userId: string;
    }): Promise<void>;
}
