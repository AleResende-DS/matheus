import { IsOptional, IsString } from 'class-validator';
export class AdminOverviewQueryDto {
    @IsOptional()
    @IsString()
    startDate?: string;
    @IsOptional()
    @IsString()
    endDate?: string;
}
