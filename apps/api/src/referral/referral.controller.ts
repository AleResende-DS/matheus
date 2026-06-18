import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ReferralService } from './referral.service';
import { CurrentUserId } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { SkipSubscriptionCheck } from '../billing/guards/subscription.guard';
import { ClaimReferralDto } from './dto/claim-referral.dto';
@ApiTags('referral')
@Controller('referral')
@SkipSubscriptionCheck()
export class ReferralController {
    constructor(private readonly referralService: ReferralService) { }
    @Get('me')
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Get my referral link, stats, and referral list' })
    getMyReferralData(
    @CurrentUserId()
    userId: string) {
        return this.referralService.getMyReferralData(userId);
    }
    @Post('claim')
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Claim a referral code after registration' })
    claim(
    @CurrentUserId()
    userId: string, 
    @Body()
    dto: ClaimReferralDto) {
        return this.referralService.claimReferral(dto.code, userId);
    }
    @Get('validate/:code')
    @Public()
    @Throttle({ default: { limit: 10, ttl: 60000 } })
    @ApiOperation({ summary: 'Validate a referral code (public, rate-limited)' })
    validate(
    @Param('code')
    code: string) {
        return this.referralService.validateCode(code);
    }
}
