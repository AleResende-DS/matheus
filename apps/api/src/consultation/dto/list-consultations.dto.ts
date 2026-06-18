import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Min } from 'class-validator';
const SORT_FIELDS = ['patient', 'datetime', 'completedAt'] as const;
type SortField = (typeof SORT_FIELDS)[number];
const ORDER_OPTIONS = ['newest', 'oldest', 'favorites'] as const;
type ConsultationOrder = (typeof ORDER_OPTIONS)[number];
export class ListConsultationsDto {
    @ApiPropertyOptional({ example: 1 })
    @IsInt()
    @Min(1)
    @Type(() => Number)
    @IsOptional()
    page?: number;
    @ApiPropertyOptional({ example: 25 })
    @IsInt()
    @Min(1)
    @Type(() => Number)
    @IsOptional()
    pageSize?: number;
    @ApiPropertyOptional({ example: 'Maria' })
    @IsString()
    @IsOptional()
    search?: string;
    @ApiPropertyOptional({ example: '2026-01-09' })
    @IsString()
    @IsOptional()
    start?: string;
    @ApiPropertyOptional({ example: '2026-01-09' })
    @IsString()
    @IsOptional()
    end?: string;
    @ApiPropertyOptional({ description: 'Include completed consultations (default: false)' })
    @Transform(({ value }) => value === 'true' || value === true)
    @IsBoolean()
    @IsOptional()
    showCompleted?: boolean;
    @ApiPropertyOptional({ description: 'Show only consultations without documents' })
    @Transform(({ value }) => value === 'true' || value === true)
    @IsBoolean()
    @IsOptional()
    noDocuments?: boolean;
    @ApiPropertyOptional({ enum: ORDER_OPTIONS })
    @IsIn(ORDER_OPTIONS)
    @IsOptional()
    order?: ConsultationOrder;
    @ApiPropertyOptional({ enum: SORT_FIELDS })
    @IsIn(SORT_FIELDS)
    @IsOptional()
    sortBy?: SortField;
    @ApiPropertyOptional({ enum: ['asc', 'desc'] })
    @IsIn(['asc', 'desc'])
    @IsOptional()
    sortDirection?: 'asc' | 'desc';
}
