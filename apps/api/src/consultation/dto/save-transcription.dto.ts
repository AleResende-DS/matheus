import { IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
export class SaveTranscriptionDto {
    @ApiProperty({
        description: 'Texto completo da transcrição da consulta',
        example: '[Dr. João]: Bom dia, como você está se sentindo?\n\n[Pcte. Maria]: Estou com dor de cabeça há 3 dias.',
    })
    @IsString()
    @MinLength(10, { message: 'Transcrição deve ter pelo menos 10 caracteres' })
    transcription: string;
}
