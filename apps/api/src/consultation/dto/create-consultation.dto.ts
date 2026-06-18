import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
export class CreateConsultationDto {
    @ApiPropertyOptional({ description: 'ID do paciente a vincular' })
    @IsString()
    @IsOptional()
    patientId?: string;
}
