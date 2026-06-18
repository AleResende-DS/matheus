import { IsOptional, IsString, MinLength } from 'class-validator';
export class ImproveMarkdownDocumentDto {
    @IsString()
    @MinLength(1)
    consultationId!: string;
    @IsString()
    @MinLength(1)
    markdown!: string;
    @IsOptional()
    @IsString()
    instructions?: string;
}
