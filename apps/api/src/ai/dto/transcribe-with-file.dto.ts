import { IsString, IsOptional, IsNumber, IsUUID } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
export class RequestUploadUrlDto {
    @ApiProperty({ description: 'Tamanho do arquivo em bytes' })
    @IsNumber()
    fileSize: number;
    @ApiProperty({ description: 'MIME type do arquivo', example: 'audio/webm' })
    @IsString()
    mimeType: string;
}
export class RequestUploadUrlResponseDto {
    @ApiProperty({ description: 'URL para upload direto ao Google' })
    uploadUrl: string;
    @ApiProperty({ description: 'ID único do upload para validação posterior' })
    uploadId: string;
    @ApiProperty({ description: 'Data/hora de expiração da URL' })
    expiresAt: string;
}
export class TranscribeWithFileDto {
    @ApiProperty({ description: 'ID do upload retornado por request-upload-url' })
    @IsUUID()
    uploadId: string;
    @ApiProperty({ description: 'URI do arquivo no Google Files' })
    @IsString()
    fileUri: string;
    @ApiProperty({ description: 'Nome do arquivo no Google Files' })
    @IsString()
    fileName: string;
    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    consultationId?: string;
    @ApiPropertyOptional()
    @IsOptional()
    @IsNumber()
    audioSeconds?: number;
}
