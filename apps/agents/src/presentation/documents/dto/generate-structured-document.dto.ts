import { IsNotEmpty, IsOptional, IsString, IsIn, MaxLength, MinLength } from 'class-validator';
export class GenerateStructuredDocumentDto {
    @IsString()
    @IsNotEmpty()
    @MinLength(1)
    @MaxLength(500)
    consultationId!: string;
    @IsString()
    @IsIn(['PRESCRIPTION', 'EXAM_REQUEST', 'CERTIFICATE', 'REFERRAL'])
    documentType!: 'PRESCRIPTION' | 'EXAM_REQUEST' | 'CERTIFICATE' | 'REFERRAL';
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
