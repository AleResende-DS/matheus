import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthModule } from './presentation/health/health.module';
import { RagModule } from './infrastructure/rag/rag.module';
import { LlmModule } from './infrastructure/llm/llm.module';
import { DocumentsModule } from './presentation/documents/documents.module';
import { AiModule } from './presentation/ai/ai.module';
import { ChatModule } from './presentation/chat/chat.module';
@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            envFilePath: '../../.env',
        }),
        HealthModule,
        RagModule,
        LlmModule,
        AiModule,
        DocumentsModule,
        ChatModule,
    ],
})
export class AppModule {
}
