import { IsOptional, IsString } from 'class-validator';
export class ImproveMarkdownDocumentDto {
    @IsOptional()
    @IsString()
    instructions?: string;
}
