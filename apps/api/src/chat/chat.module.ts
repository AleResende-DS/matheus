import { Module } from '@nestjs/common';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { ChatQuotaService } from './chat-quota.service';
import { AiModule } from '../ai/ai.module';
@Module({
    imports: [AiModule],
    controllers: [ChatController],
    providers: [ChatService, ChatQuotaService],
})
export class ChatModule {
}
