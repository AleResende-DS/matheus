import { Inject, Injectable } from '@nestjs/common';
import { DOCUMENT_TEMPLATE_REPOSITORY } from '../tokens';
import { DocumentTemplateRepository } from '../ports/document-template.repository';
@Injectable()
export class IncrementTemplateUsageUseCase {
    constructor(
    @Inject(DOCUMENT_TEMPLATE_REPOSITORY)
    private readonly repo: DocumentTemplateRepository) { }
    async execute(input: {
        templateId: string;
        userId: string;
    }) {
        await this.repo.incrementUsage({ id: input.templateId, userId: input.userId });
    }
}
