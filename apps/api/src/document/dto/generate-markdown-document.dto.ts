import { IsString, MinLength } from 'class-validator';
export class GenerateMarkdownDocumentDto {
    @IsString()
    @MinLength(1)
    templateId!: string;
}
