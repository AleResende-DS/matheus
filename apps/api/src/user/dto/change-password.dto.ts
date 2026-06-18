import { IsNotEmpty, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
export class ChangePasswordDto {
    @ApiProperty({ example: 'senhaAtual123' })
    @IsString()
    @IsNotEmpty()
    currentPassword: string;
    @ApiProperty({ example: 'novaSenha456', minLength: 8 })
    @IsString()
    @MinLength(8)
    newPassword: string;
}
