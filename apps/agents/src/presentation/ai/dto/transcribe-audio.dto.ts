import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';
export class TranscribeAudioDto {
    @ApiProperty({ description: 'Base64 do áudio (sem prefixo data:...)' })
    @IsString()
    @IsNotEmpty()
    audioBase64!: string;
    @ApiProperty({ description: 'MIME type do áudio (ex.: audio/mp3, audio/webm)' })
    @IsString()
    @IsNotEmpty()
    mimeType!: string;
}
