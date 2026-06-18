import { IsString, IsNotEmpty, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
export class ClaimReferralDto {
    @ApiProperty({ example: 'DR-A3F9B2', description: 'Referral code to claim' })
    @IsString()
    @IsNotEmpty()
    @Matches(/^DR-[A-F0-9]{6}$/, { message: 'Invalid referral code format' })
    code: string;
}
