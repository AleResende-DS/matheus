import { Module, forwardRef } from '@nestjs/common';
import { AiController } from './ai.controller';
import { ConsultationModule } from '../consultation/consultation.module';
import { RedisModule } from '../redis/redis.module';
import { AgentsClient } from './agents.client';
import { AiAgentRunService } from './ai-agent-run.service';
@Module({
    imports: [forwardRef(() => ConsultationModule), RedisModule],
    controllers: [AiController],
    providers: [AgentsClient, AiAgentRunService],
    exports: [AgentsClient, AiAgentRunService],
})
export class AiModule {
}
