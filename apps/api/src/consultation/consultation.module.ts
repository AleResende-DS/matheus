import { Module, forwardRef } from '@nestjs/common';
import { ConsultationController } from './consultation.controller';
import { ConsultationService } from './consultation.service';
import { ConsultationEventsService } from './consultation-events.service';
import { AiModule } from '../ai/ai.module';
import { StorageModule } from '../storage/storage.module';
import { BillingModule } from '../billing/billing.module';
import { PatientModule } from '../patient/patient.module';
import { NotificationModule } from '../notification/notification.module';
@Module({
    imports: [forwardRef(() => AiModule), StorageModule, BillingModule, PatientModule, NotificationModule],
    controllers: [ConsultationController],
    providers: [ConsultationService, ConsultationEventsService],
    exports: [ConsultationService, ConsultationEventsService],
})
export class ConsultationModule {
}
