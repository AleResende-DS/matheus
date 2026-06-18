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
