import { Inject, Injectable } from '@nestjs/common';
import { DOCUMENT_TEMPLATE_REPOSITORY, } from '../tokens';
import { DocumentTemplateRepository, ListDocumentTemplatesInput, } from '../ports/document-template.repository';
@Injectable()
export class ListDocumentTemplatesUseCase {
    constructor(
    @Inject(DOCUMENT_TEMPLATE_REPOSITORY)
    private readonly repo: DocumentTemplateRepository) { }
    async execute(input: ListDocumentTemplatesInput) {
        await this.repo.ensureDefaultTemplates(input.userId);
        return this.repo.list(input);
    }
}
