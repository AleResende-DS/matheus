import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsEnum, IsNotEmpty } from 'class-validator';
import { BillingInterval, BillingIntervalEnum } from '../billing.constants';
export class CreateCheckoutDto {
    @ApiProperty({ description: 'URL to return after checkout' })
    @IsString()
    @IsNotEmpty()
    returnUrl: string;
    @ApiPropertyOptional({ enum: ['MONTHLY', 'YEARLY'], default: 'MONTHLY' })
    @IsEnum(BillingIntervalEnum)
    @IsOptional()
    interval?: BillingInterval;
}
export class CreateCheckoutResponseDto {
    @ApiProperty({ description: 'Stripe checkout URL', nullable: true })
    url: string | null;
    @ApiPropertyOptional({ description: 'Session ID for tracking' })
    sessionId?: string;
}
export class CreatePortalDto {
    @ApiProperty({ description: 'URL to return after portal session' })
    @IsString()
    @IsNotEmpty()
    returnUrl: string;
}
export class CreatePortalResponseDto {
    @ApiProperty({ description: 'Stripe portal URL' })
    url: string;
}
