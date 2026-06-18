import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MinLength, MaxLength } from 'class-validator';
export class RefineTemplateDto {
    @ApiProperty({
        description: 'Nome atual do template',
        example: 'Anamnese Cardiológica',
    })
    @IsString()
    @IsNotEmpty()
    @MaxLength(25)
    currentName!: string;
    @ApiProperty({
        description: 'Conteúdo atual do template em Markdown',
        example: '### Queixa Principal\n\n[Descrição da queixa]...',
    })
    @IsString()
    @IsNotEmpty()
    @MinLength(10, { message: 'O conteúdo deve ter pelo menos 10 caracteres' })
    currentPrompt!: string;
    @ApiProperty({
        description: 'Instrução de refinamento do usuário',
        example: 'Adicione uma seção para histórico familiar de doenças cardíacas',
    })
    @IsString()
    @IsNotEmpty()
    @MinLength(5, { message: 'A instrução deve ter pelo menos 5 caracteres' })
    instruction!: string;
}
export class RefineTemplateResponseDto {
    @ApiProperty({ description: 'Nome do template (possivelmente ajustado)' })
    name!: string;
    @ApiProperty({ description: 'Conteúdo refinado do template em Markdown' })
    prompt!: string;
    @ApiProperty({ description: 'Metadados do refinamento' })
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
