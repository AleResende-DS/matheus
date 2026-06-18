import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { DOCUMENT_TEMPLATE_REPOSITORY } from '../tokens';
import { DocumentTemplateRepository, UpdateDocumentTemplateInput, } from '../ports/document-template.repository';
@Injectable()
export class UpdateDocumentTemplateUseCase {
    constructor(
    @Inject(DOCUMENT_TEMPLATE_REPOSITORY)
    private readonly repo: DocumentTemplateRepository) { }
    async execute(input: {
        id: string;
        userId: string;
        data: UpdateDocumentTemplateInput;
    }) {
        const template = await this.repo.findById(input.id, input.userId);
        if (!template) {
            throw new NotFoundException('Template não encontrado');
        }
        if (template.isSystem) {
            throw new BadRequestException('Templates do sistema não podem ser editados');
        }
        return this.repo.update(input.id, input.userId, input.data);
    }
}
