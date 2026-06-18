import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DOCUMENT_TEMPLATE_REPOSITORY } from '../tokens';
import { CreateDocumentTemplateInput, DocumentTemplateRepository, } from '../ports/document-template.repository';
@Injectable()
export class CreateDocumentTemplateUseCase {
    constructor(
    @Inject(DOCUMENT_TEMPLATE_REPOSITORY)
    private readonly repo: DocumentTemplateRepository) { }
    async execute(input: Omit<CreateDocumentTemplateInput, 'key' | 'isSystem'>) {
        const key = `CUSTOM_${randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()}`;
        return this.repo.create({ ...input, key, isSystem: false });
    }
}
