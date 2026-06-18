import { Module } from '@nestjs/common';
import { AccountDeletionController } from './account-deletion.controller';
import { AccountDeletionService } from './account-deletion.service';
import { AnonymizerService } from './anonymizer.service';
import { DeletionCronService } from './deletion-cron.service';
import { StorageModule } from '../storage/storage.module';
@Module({
    imports: [StorageModule],
    controllers: [AccountDeletionController],
    providers: [
        AccountDeletionService,
        AnonymizerService,
        DeletionCronService,
    ],
    exports: [AnonymizerService],
})
export class AccountDeletionModule {
}
