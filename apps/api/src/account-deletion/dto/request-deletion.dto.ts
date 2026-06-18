import { IsEmail, IsOptional, IsString, MaxLength } from 'class-validator';
export class RequestDeletionDto {
    @IsEmail({}, { message: 'Email inválido' })
    confirmEmail!: string;
    @IsOptional()
    @IsString()
    @MaxLength(500)
    reason?: string;
}
