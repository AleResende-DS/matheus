import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { FeedbackService } from './feedback.service';
import { CreateFeedbackDto } from './dto/create-feedback.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { SkipSubscriptionCheck } from '../billing/guards/subscription.guard';
@ApiTags('feedback')
@ApiBearerAuth()
@Controller('feedback')
@SkipSubscriptionCheck()
export class FeedbackController {
    constructor(private readonly feedbackService: FeedbackService) { }
    @Post()
    @HttpCode(HttpStatus.CREATED)
    @ApiOperation({ summary: 'Submeter feedback ou sugestão' })
    create(
    @CurrentUser('id')
    userId: string, 
    @Body()
    dto: CreateFeedbackDto) {
        return this.feedbackService.create(userId, dto);
    }
}
