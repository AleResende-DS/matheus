import { Module } from '@nestjs/common';
import { DocumentController } from './document.controller';
import { DocumentService } from './document.service';
import { ConsultationModule } from '../consultation/consultation.module';
import { StorageModule } from '../storage/storage.module';
import { AiModule } from '../ai/ai.module';
import { DocumentTemplateModule } from '../document-template/document-template.module';
@Module({
    imports: [ConsultationModule, StorageModule, AiModule, DocumentTemplateModule],
    controllers: [DocumentController],
    providers: [DocumentService],
    exports: [DocumentService],
})
export class DocumentModule {
}
