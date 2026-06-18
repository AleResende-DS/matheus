import { IsBoolean, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
export class UpdateDocumentTemplateDto {
    @IsOptional()
    @IsString()
    @MinLength(2)
    @MaxLength(120)
    name?: string;
    @IsOptional()
    @IsString()
    @MaxLength(400)
    description?: string;
    @IsOptional()
    @IsString()
    @MinLength(10)
    @MaxLength(50000)
    prompt?: string;
    @IsOptional()
    @IsBoolean()
    isActive?: boolean;
}
