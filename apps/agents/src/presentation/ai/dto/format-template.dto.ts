import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MinLength } from 'class-validator';
export class FormatTemplateDto {
    @ApiProperty({
        description: 'Conteúdo do template em Markdown para formatar',
        example: '# Anamnese\n\nQueixa principal: [campo]\n\nHistória: [campo]',
    })
    @IsString()
    @IsNotEmpty()
    @MinLength(10, { message: 'O conteúdo deve ter pelo menos 10 caracteres' })
    content!: string;
}
export class FormatTemplateResponseDto {
    @ApiProperty({ description: 'Conteúdo formatado em Markdown' })
    content!: string;
    @ApiProperty({ description: 'Metadados da formatação' })
    meta!: {
        prompt: {
            id: string;
            version: number;
        };
        provider: string;
        model: string;
        usage?: {
            promptTokens?: number;
            outputTokens?: number;
            totalTokens?: number;
        };
    };
}
