import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BillingInterval, TrialPhase, PlanStatus } from '../billing.constants';
export class PendingIntervalChangeDto {
    @ApiProperty({ enum: ['MONTHLY', 'YEARLY'] })
    interval: BillingInterval;
    @ApiProperty({ description: 'When the change will take effect (ISO string)' })
    effectiveAt: string;
}
export class TrialStatusDto {
    @ApiProperty({ enum: ['PHASE_1', 'PHASE_2', 'NONE'] })
    phase: TrialPhase;
    @ApiProperty({ description: 'Number of consultations used in Phase 1' })
    consultationsUsed: number;
    @ApiProperty({ description: 'Maximum consultations allowed in Phase 1' })
    consultationsLimit: number;
    @ApiPropertyOptional({ description: 'Days remaining in Phase 2 trial' })
    daysRemainingPhase2: number | null;
    @ApiProperty({ description: 'Whether the trial is blocked' })
    isBlocked: boolean;
    @ApiProperty({ description: 'Whether to show warning banner' })
    showWarning: boolean;
}
export class PlanInfoDto {
    @ApiPropertyOptional({ enum: ['MONTHLY', 'YEARLY'] })
    interval: BillingInterval | null;
    @ApiProperty({ enum: ['TRIAL', 'ACTIVE', 'PAST_DUE', 'CANCELLED', 'INACTIVE', 'COMPLIMENTARY'] })
    status: PlanStatus;
}
export class BillingInfoDto {
    @ApiPropertyOptional({ description: 'Next billing date' })
    nextBillingDate: string | null;
    @ApiProperty({ description: 'Estimated amount in cents' })
    estimatedAmount: number;
    @ApiProperty({ description: 'Currency code' })
    currency: string;
}
export class PriceInfoDto {
    @ApiProperty()
    interval: string;
    @ApiProperty({ description: 'Price in cents' })
    price: number;
}
export class BillingStatusResponseDto {
    @ApiProperty({ type: TrialStatusDto })
    trial: TrialStatusDto;
    @ApiProperty({ type: PlanInfoDto })
    plan: PlanInfoDto;
    @ApiProperty({ type: BillingInfoDto })
    billing: BillingInfoDto;
    @ApiProperty({ type: [PriceInfoDto] })
    prices: PriceInfoDto[];
    @ApiPropertyOptional({ type: PendingIntervalChangeDto })
    pendingIntervalChange?: PendingIntervalChangeDto | null;
    @ApiProperty({ description: 'Whether user can create new consultations' })
    canCreateConsultation: boolean;
    @ApiProperty({ description: 'Whether the account is in read-only mode' })
    isReadOnly: boolean;
    @ApiPropertyOptional({ description: 'When complimentary access expires (ISO string)' })
    complimentaryExpiresAt?: string | null;
}
