import { Module } from '@nestjs/common';
import { DataRetentionScheduler } from './retention/data-retention.scheduler';
@Module({
    providers: [DataRetentionScheduler],
})
export class GovernanceModule {
}
