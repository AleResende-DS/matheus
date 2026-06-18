import { Module } from '@nestjs/common';
import { RagModule } from '../../infrastructure/rag/rag.module';
import { ChatAgentController } from './chat.controller';
import { ChatCompletionUseCase } from '../../application/use-cases/chat-completion.usecase';
@Module({
    imports: [RagModule],
    controllers: [ChatAgentController],
    providers: [ChatCompletionUseCase],
    exports: [ChatCompletionUseCase],
})
export class ChatModule {
}
