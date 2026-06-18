import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { DOCUMENT_TEMPLATE_REPOSITORY } from '../tokens';
import { DocumentTemplateRepository } from '../ports/document-template.repository';
@Injectable()
export class GetDocumentTemplateByIdUseCase {
    constructor(
    @Inject(DOCUMENT_TEMPLATE_REPOSITORY)
    private readonly repo: DocumentTemplateRepository) { }
    async execute(input: {
        id: string;
        userId: string;
    }) {
        const template = await this.repo.findById(input.id, input.userId);
        if (!template) {
            throw new NotFoundException('Template não encontrado');
        }
        return template;
    }
}
