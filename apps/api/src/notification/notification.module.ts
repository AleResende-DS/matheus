import { Module } from '@nestjs/common';
import { NotificationService } from './notification.service';
import { NotificationEventsService } from './notification-events.service';
import { NotificationController } from './notification.controller';
@Module({
    controllers: [NotificationController],
    providers: [NotificationService, NotificationEventsService],
    exports: [NotificationService, NotificationEventsService],
})
export class NotificationModule {
}
