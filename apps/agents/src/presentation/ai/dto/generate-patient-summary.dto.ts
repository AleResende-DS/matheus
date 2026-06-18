import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';
export class GeneratePatientSummaryDto {
    @ApiProperty({ description: 'Texto com informações do paciente (preferir sem PII)' })
    @IsString()
    @IsNotEmpty()
    patientInfo!: string;
    @ApiProperty({ description: 'Texto com histórico de consultas (preferir sem PII)' })
    @IsString()
    @IsNotEmpty()
    consultationsContext!: string;
}
