import { IsOptional, IsString, IsIn } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
export class UpdateUserDto {
    @ApiPropertyOptional({ example: 'Dr. João Silva' })
    @IsString()
    @IsOptional()
    @Transform(({ value }) => value?.trim())
    name?: string;
    @ApiPropertyOptional({ example: 'DR', enum: ['DR', 'DRA'] })
    @IsIn(['DR', 'DRA'])
    @IsOptional()
    gender?: string;
    @ApiPropertyOptional({ example: '(11) 99999-9999' })
    @IsString()
    @IsOptional()
    @Transform(({ value }) => value?.replace(/[^\d]/g, ''))
    phone?: string;
    @ApiPropertyOptional({ example: '123456-SP' })
    @IsString()
    @IsOptional()
    @Transform(({ value }) => value?.trim())
    crm?: string;
    @ApiPropertyOptional({ example: '12345' })
    @IsString()
    @IsOptional()
    @Transform(({ value }) => value?.trim())
    rqe?: string;
    @ApiPropertyOptional({ example: 'Cardiologia' })
    @IsString()
    @IsOptional()
    @Transform(({ value }) => value?.trim())
    specialty?: string;
    @ApiPropertyOptional({ example: 'Arritmias' })
    @IsString()
    @IsOptional()
    @Transform(({ value }) => value?.trim())
    subSpecialty?: string;
    @IsOptional()
    @IsString()
    @Transform(({ value }) => value?.trim())
    clinicName?: string;
    @IsOptional()
    @IsString()
    @Transform(({ value }) => value?.trim())
    address?: string;
    @IsOptional()
    @IsString()
    @Transform(({ value }) => value?.trim())
    addressNumber?: string;
    @IsOptional()
    @IsString()
    @Transform(({ value }) => value?.trim())
    neighborhood?: string;
    @IsOptional()
    @IsString()
    @Transform(({ value }) => value?.trim())
    city?: string;
    @IsOptional()
    @IsString()
    @Transform(({ value }) => value?.trim())
    state?: string;
    @IsOptional()
    @IsString()
    @Transform(({ value }) => value?.replace(/\D/g, '').slice(0, 8))
    zipCode?: string;
}
