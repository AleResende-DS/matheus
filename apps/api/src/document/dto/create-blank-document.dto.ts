import { IsString, MinLength, MaxLength, IsOptional, IsIn } from 'class-validator';
export class CreateBlankDocumentDto {
    @IsString()
    @MinLength(1)
    @MaxLength(200)
    title!: string;
    @IsOptional()
    @IsString()
    @IsIn(['PRESCRIPTION', 'EXAM_REQUEST', 'REFERRAL', 'CERTIFICATE', 'REPORT', 'ANAMNESIS', 'MEDICAL_REPORT', 'ATTENDANCE_DECLARATION', 'COUNTER_REFERRAL'])
    type?: string;
}
