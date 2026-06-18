import { Module } from '@nestjs/common';
import { GenerateMarkdownDocumentUseCase } from '../../application/use-cases/generate-markdown-document.usecase';
import { ImproveMarkdownDocumentUseCase } from '../../application/use-cases/improve-markdown-document.usecase';
import { GenerateStructuredDocumentUseCase } from '../../application/use-cases/generate-structured-document.usecase';
import { LlmModule } from '../../infrastructure/llm/llm.module';
import { DocumentsController } from './documents.controller';
@Module({
    imports: [LlmModule],
    controllers: [DocumentsController],
    providers: [
        GenerateMarkdownDocumentUseCase,
        ImproveMarkdownDocumentUseCase,
        GenerateStructuredDocumentUseCase,
    ],
    exports: [
        GenerateMarkdownDocumentUseCase,
        ImproveMarkdownDocumentUseCase,
        GenerateStructuredDocumentUseCase,
    ],
})
export class DocumentsModule {
}
