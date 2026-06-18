import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsArray, IsOptional, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
class PrescriptionItemDto {
    @IsString()
    @IsNotEmpty()
    pharmacologicalName!: string;
    @IsString()
    @IsOptional()
    commercialName?: string;
    @IsString()
    @IsNotEmpty()
    dose!: string;
    @IsString()
    @IsNotEmpty()
    dosage!: string;
    @IsString()
    @IsOptional()
    duration?: string;
    @IsString()
    @IsOptional()
    observations?: string;
}
class CurrentMedicalDataDto {
    @IsArray()
    @IsString({ each: true })
    @IsOptional()
    allergies?: string[];
    @IsArray()
    @IsString({ each: true })
    @IsOptional()
    familyHistory?: string[];
    @IsArray()
    @IsString({ each: true })
    @IsOptional()
    personalHistory?: string[];
    @IsArray()
    @IsString({ each: true })
    @IsOptional()
    activeMedications?: string[];
    @IsArray()
    @IsString({ each: true })
    @IsOptional()
    activeDiagnoses?: string[];
    @IsArray()
    @IsString({ each: true })
    @IsOptional()
    surgicalHistory?: string[];
}
export class UpdatePatientDataDto {
    @ApiProperty({ description: 'Transcrição completa da consulta' })
    @IsString()
    @IsNotEmpty()
    transcription!: string;
    @ApiProperty({ description: 'Prescrições estruturadas da consulta' })
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => PrescriptionItemDto)
    prescriptions!: PrescriptionItemDto[];
    @ApiProperty({ description: 'Dados médicos atuais do paciente' })
    @ValidateNested()
    @Type(() => CurrentMedicalDataDto)
    currentMedicalData!: CurrentMedicalDataDto;
}
