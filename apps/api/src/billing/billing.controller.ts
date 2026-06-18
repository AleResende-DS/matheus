import { Controller, Get, Post, Body, Headers, Req, Ip, } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { Request } from 'express';
import { BillingService } from './billing.service';
import { StripeWebhookService } from './services/stripe-webhook.service';
import { CurrentUserId } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { SkipSubscriptionCheck } from './guards/subscription.guard';
import { CreateCheckoutDto, CreateCheckoutResponseDto, CreatePortalDto, CreatePortalResponseDto, BillingStatusResponseDto, ChangeIntervalDto, ChangeIntervalResponseDto, } from './dto';
@ApiTags('billing')
@Controller('billing')
@SkipSubscriptionCheck()
export class BillingController {
    constructor(private readonly billingService: BillingService, private readonly webhookService: StripeWebhookService) { }
    @Post('checkout')
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Create Stripe checkout session' })
    @ApiResponse({ status: 200, type: CreateCheckoutResponseDto })
    createCheckout(
    @CurrentUserId()
    userId: string, 
    @Body()
    dto: CreateCheckoutDto, 
    @Ip()
    ipAddress: string): Promise<CreateCheckoutResponseDto> {
        return this.billingService.createCheckoutSession(userId, dto.returnUrl, dto.interval, ipAddress);
    }
    @Post('interval')
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Change billing interval (monthly/yearly)' })
    @ApiResponse({ status: 200, type: ChangeIntervalResponseDto })
    changeInterval(
    @CurrentUserId()
    userId: string, 
    @Body()
    dto: ChangeIntervalDto, 
    @Ip()
    ipAddress: string): Promise<ChangeIntervalResponseDto> {
        return this.billingService.changeBillingInterval(userId, dto.interval, ipAddress);
    }
    @Post('portal')
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Create billing portal session' })
    @ApiResponse({ status: 200, type: CreatePortalResponseDto })
    createPortal(
    @CurrentUserId()
    userId: string, 
    @Body()
    dto: CreatePortalDto, 
    @Ip()
    ipAddress: string): Promise<CreatePortalResponseDto> {
        return this.billingService.createPortalSession(userId, dto.returnUrl, ipAddress);
    }
    @Get('status')
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Get complete billing status' })
    @ApiResponse({ status: 200, type: BillingStatusResponseDto })
    getStatus(
    @CurrentUserId()
    userId: string): Promise<BillingStatusResponseDto> {
        return this.billingService.getBillingStatus(userId);
    }
    @Post('webhook')
    @Public()
    @ApiOperation({ summary: 'Stripe webhook handler' })
    handleWebhook(
    @Req()
    req: Request, 
    @Headers('stripe-signature')
    signature: string) {
        const payload = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body));
        return this.webhookService.handleWebhook(payload, signature);
    }
}
