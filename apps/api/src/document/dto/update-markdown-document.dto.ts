import { IsString, MinLength } from 'class-validator';
export class UpdateMarkdownDocumentDto {
    @IsString()
    @MinLength(1)
    markdown!: string;
}
