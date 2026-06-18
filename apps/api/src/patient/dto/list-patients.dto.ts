import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';
export class ListPatientsDto {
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
}
