import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DOCUMENT_TEMPLATE_REPOSITORY } from '../tokens';
import { DocumentTemplateRepository } from '../ports/document-template.repository';
@Injectable()
export class DuplicateDocumentTemplateUseCase {
    constructor(
    @Inject(DOCUMENT_TEMPLATE_REPOSITORY)
    private readonly repo: DocumentTemplateRepository) { }
    async execute(input: {
        sourceId: string;
        userId: string;
        name?: string;
    }) {
        const sourceTemplate = await this.repo.findById(input.sourceId, input.userId);
        if (!sourceTemplate) {
            throw new NotFoundException('Template de origem não encontrado');
        }
        const key = `CUSTOM_${randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()}`;
        const name = input.name || `${sourceTemplate.name} - Cópia`;
        return this.repo.create({
            userId: input.userId,
            key,
            name,
            description: sourceTemplate.description,
            prompt: sourceTemplate.prompt,
            isActive: true,
            isSystem: false,
        });
    }
}
