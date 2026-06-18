import { IsString, IsOptional, IsDateString, IsObject } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
export class CreatePatientDto {
    @ApiProperty({ example: 'Maria Silva' })
    @IsString()
    @Transform(({ value }) => value?.trim())
    name: string;
    @ApiPropertyOptional({ example: '123.456.789-00' })
    @IsString()
    @IsOptional()
    @Transform(({ value }) => value?.replace(/\D/g, ''))
    cpf?: string;
    @ApiPropertyOptional({ example: '1990-05-15' })
    @IsDateString()
    @IsOptional()
    birthDate?: string;
    @ApiPropertyOptional({ example: 'maria@email.com' })
    @IsString()
    @IsOptional()
    @Transform(({ value }) => value?.trim().toLowerCase())
    email?: string;
    @ApiPropertyOptional({ example: '11999999999' })
    @IsString()
    @IsOptional()
    @Transform(({ value }) => value?.replace(/\D/g, ''))
    phone?: string;
    @ApiPropertyOptional({ example: '01001000' })
    @IsString()
    @IsOptional()
    @Transform(({ value }) => value?.replace(/\D/g, '').slice(0, 8))
    zipCode?: string;
    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    @Transform(({ value }) => value?.trim())
    street?: string;
    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    @Transform(({ value }) => value?.trim())
    number?: string;
    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    @Transform(({ value }) => value?.trim())
    complement?: string;
    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    @Transform(({ value }) => value?.trim())
    neighborhood?: string;
    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    @Transform(({ value }) => value?.trim())
    city?: string;
    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    @Transform(({ value }) => value?.trim())
    state?: string;
    @ApiPropertyOptional()
    @IsObject()
    @IsOptional()
    medicalData?: Record<string, any>;
}
