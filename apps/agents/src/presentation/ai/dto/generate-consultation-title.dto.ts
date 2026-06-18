import { IsString, MinLength } from 'class-validator';
export class GenerateConsultationTitleDto {
    @IsString()
    @MinLength(1)
    transcription!: string;
}
