import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { BillingInterval, BillingIntervalEnum } from '../billing.constants';
export class ChangeIntervalDto {
    @ApiProperty({ enum: ['MONTHLY', 'YEARLY'] })
    @IsEnum(BillingIntervalEnum)
    interval: BillingInterval;
}
export class ChangeIntervalResponseDto {
    @ApiProperty()
    success: boolean;
    @ApiProperty({ description: 'Whether the change was scheduled for period end' })
    scheduled: boolean;
    @ApiPropertyOptional({ description: 'When the change will take effect (ISO string)' })
    effectiveAt?: string;
}
