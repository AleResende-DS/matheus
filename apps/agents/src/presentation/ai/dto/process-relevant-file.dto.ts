import { IsString, IsNotEmpty } from 'class-validator';
export class ProcessRelevantFileDto {
    @IsString()
    @IsNotEmpty()
    fileBase64: string;
    @IsString()
    @IsNotEmpty()
    fileName: string;
    @IsString()
    @IsNotEmpty()
    mimeType: string;
}
export class ProcessRelevantFileResponseDto {
    extractedText: string;
    meta: {
        provider: string;
        model: string;
        usage?: {
            promptTokens?: number;
            outputTokens?: number;
            totalTokens?: number;
        };
    };
}
