import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
export class ProcessRelevantFileWithFileUriDto {
    @IsString()
    @IsNotEmpty()
    fileUri: string;
    @IsString()
    @IsNotEmpty()
    fileName: string;
    @IsString()
    @IsNotEmpty()
    mimeType: string;
    @IsOptional()
    @IsString()
    originalFileName?: string;
}
