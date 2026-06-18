import { IsString, IsOptional, IsNotEmpty, IsBoolean, IsNumber, Min, IsIn, Matches } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
export class TranscribeAudioDto {
    @ApiProperty({
        description: 'Base64 encoded audio data',
        example: 'SGVsbG8gV29ybGQ=...',
    })
    @IsString()
    @IsNotEmpty()
    @Matches(/^[A-Za-z0-9+/]+=*$/, { message: 'audioBase64 must be valid base64' })
    audioBase64: string;
    @ApiProperty({
        description: 'MIME type of the audio file',
        example: 'audio/mp3',
        enum: ['audio/mp3', 'audio/mpeg', 'audio/wav', 'audio/webm', 'audio/ogg', 'audio/m4a', 'audio/aac', 'audio/mp4', 'audio/x-m4a'],
    })
    @IsString()
    @IsNotEmpty()
    @IsIn(['audio/mp3', 'audio/mpeg', 'audio/wav', 'audio/webm', 'audio/ogg', 'audio/m4a', 'audio/aac', 'audio/mp4', 'audio/x-m4a'])
    mimeType: string;
    @ApiPropertyOptional({
        description: 'Consultation ID to save transcription',
    })
    @IsString()
    @IsOptional()
    consultationId?: string;
    @ApiPropertyOptional({
        description: 'Whether to automatically save the transcription to the database when complete',
        default: true,
    })
    @IsBoolean()
    @IsOptional()
    autoSave?: boolean;
    @ApiPropertyOptional({
        description: 'Duração do áudio em segundos (para telemetria BI)',
        example: 42.3,
    })
    @IsNumber()
    @Min(0)
    @IsOptional()
    audioSeconds?: number;
}
