import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MinLength } from 'class-validator';
export class GenerateTemplateDto {
    @ApiProperty({
        description: 'Descrição do template desejado',
        example: 'Template de anamnese cardiológica com seções para queixa principal, HDA, antecedentes e exame físico',
    })
    @IsString()
    @IsNotEmpty()
    @MinLength(10, { message: 'A descrição deve ter pelo menos 10 caracteres' })
    description!: string;
}
