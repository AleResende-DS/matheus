import { IsOptional, IsString, IsInt, Min, Max, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';
export class AdminLeadsQueryDto {
    @IsOptional()
    @IsString()
    search?: string;
    @IsOptional()
    @IsString()
    status?: string;
    @IsOptional()
    @IsString()
    specialty?: string;
    @IsOptional()
    @IsString()
    consultationsRange?: string;
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    page?: number;
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(100)
    pageSize?: number;
    @IsOptional()
    @IsString()
    sortBy?: string;
    @IsOptional()
    @IsEnum(['asc', 'desc'])
    sortOrder?: 'asc' | 'desc';
}
