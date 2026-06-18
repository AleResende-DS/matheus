import { Module } from '@nestjs/common';
import { DOCUMENT_TEMPLATE_REPOSITORY } from './application/tokens';
import { CreateDocumentTemplateUseCase } from './application/use-cases/create-document-template.usecase';
import { DeleteDocumentTemplateUseCase } from './application/use-cases/delete-document-template.usecase';
import { DuplicateDocumentTemplateUseCase } from './application/use-cases/duplicate-document-template.usecase';
import { GetDocumentTemplateByIdUseCase } from './application/use-cases/get-document-template-by-id.usecase';
import { IncrementTemplateUsageUseCase } from './application/use-cases/increment-template-usage.usecase';
import { ListDocumentTemplatesUseCase } from './application/use-cases/list-document-templates.usecase';
import { ToggleTemplateActiveUseCase } from './application/use-cases/toggle-template-active.usecase';
import { UpdateDocumentTemplateUseCase } from './application/use-cases/update-document-template.usecase';
import { PrismaDocumentTemplateRepository } from './infrastructure/prisma-document-template.repository';
import { DocumentTemplateController } from './presentation/document-template.controller';
@Module({
    controllers: [DocumentTemplateController],
    providers: [
        PrismaDocumentTemplateRepository,
        {
            provide: DOCUMENT_TEMPLATE_REPOSITORY,
            useExisting: PrismaDocumentTemplateRepository,
        },
        ListDocumentTemplatesUseCase,
        CreateDocumentTemplateUseCase,
        GetDocumentTemplateByIdUseCase,
        UpdateDocumentTemplateUseCase,
        DeleteDocumentTemplateUseCase,
        ToggleTemplateActiveUseCase,
        DuplicateDocumentTemplateUseCase,
        IncrementTemplateUsageUseCase,
    ],
    exports: [
        ListDocumentTemplatesUseCase,
        CreateDocumentTemplateUseCase,
        IncrementTemplateUsageUseCase,
    ],
})
export class DocumentTemplateModule {
}
