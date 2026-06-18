import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
export class TranscribeWithFileUriDto {
    @ApiProperty({ description: 'URI do arquivo no Google Files (ex: files/xxx)' })
    @IsString()
    fileUri: string;
    @ApiProperty({ description: 'Nome do arquivo no Google Files (ex: files/xxx)' })
    @IsString()
    fileName: string;
    @ApiProperty({ description: 'MIME type do arquivo', example: 'audio/webm' })
    @IsString()
    mimeType: string;
}
