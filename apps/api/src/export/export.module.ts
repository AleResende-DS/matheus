import { Module } from '@nestjs/common';
import { ExportController } from './export.controller';
import { ExportService } from './export.service';
import { PrismaModule } from '../prisma/prisma.module';
import { DocumentModule } from '../document/document.module';
@Module({
    imports: [PrismaModule, DocumentModule],
    controllers: [ExportController],
    providers: [ExportService],
})
export class ExportModule {
}
