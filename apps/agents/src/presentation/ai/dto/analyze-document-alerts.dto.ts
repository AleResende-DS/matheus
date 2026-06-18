import { IsString, IsOptional, IsArray, ValidateNested, IsNumber, MaxLength, MinLength } from 'class-validator';
import { Type } from 'class-transformer';
import type { DocumentAlertsResult } from '@yourbrand/shared';
class DocumentDto {
    @IsString()
    id!: string;
    @IsString()
    type!: string;
    @IsString()
    markdown!: string;
}
class PatientContextDto {
    @IsOptional()
    @IsNumber()
    age?: number;
    @IsOptional()
    @IsString()
    gender?: string;
    @IsOptional()
    @IsString()
    allergies?: string;
    @IsOptional()
    @IsArray()
    conditions?: string[];
    @IsOptional()
    @IsArray()
    chronicMedications?: string[];
}
class DismissedAlertDto {
    @IsString()
    documentId!: string;
    @IsString()
    title!: string;
    @IsString()
    description!: string;
}
export class AnalyzeDocumentAlertsDto {
    @IsString()
    @MinLength(1)
    @MaxLength(100000)
    transcription!: string;
    @IsOptional()
    @IsString()
    @MaxLength(50000)
    relevantInfo?: string;
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => DocumentDto)
    documents!: DocumentDto[];
    @IsOptional()
    @ValidateNested()
    @Type(() => PatientContextDto)
    patientContext?: PatientContextDto;
    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => DismissedAlertDto)
    dismissedAlerts?: DismissedAlertDto[];
}
export class AnalyzeDocumentAlertsResponseDto {
    alerts!: DocumentAlertsResult;
    meta?: {
        prompt: {
            id: string;
            version: number;
        };
        provider: string;
        model: string;
        usage?: {
            promptTokens?: number;
            outputTokens?: number;
            totalTokens?: number;
        };
    };
}
