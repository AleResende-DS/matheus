import { IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
export class GenerateMarkdownDocumentDto {
    @IsString()
    @IsNotEmpty()
    @MinLength(1)
    @MaxLength(500)
    consultationId!: string;
    @IsString()
    @IsNotEmpty()
    @MinLength(1)
    @MaxLength(50000)
    templatePrompt!: string;
    @IsString()
    @IsNotEmpty()
    @MinLength(1)
    @MaxLength(100000)
    transcription!: string;
    @IsOptional()
    @IsString()
    @MaxLength(50000)
    relevantInfo?: string;
}
