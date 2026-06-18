import { Controller, Post, Get, Body, Param, HttpCode, HttpStatus } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { IsEmail, IsString, MinLength, MaxLength } from 'class-validator';
import { Public } from '../common/decorators/public.decorator';
import { PasswordResetService } from './password-reset.service';
class RequestPasswordResetDto {
    @IsEmail({}, { message: 'Email inválido' })
    email: string;
}
class ResetPasswordDto {
    @IsString()
    token: string;
    @IsString()
    @MinLength(8, { message: 'A senha deve ter pelo menos 8 caracteres' })
    @MaxLength(128, { message: 'A senha deve ter no máximo 128 caracteres' })
    newPassword: string;
}
@Controller('password')
export class PasswordResetController {
    constructor(private readonly passwordResetService: PasswordResetService) { }
    @Public()
    @Throttle({ default: { limit: 5, ttl: 60000 } })
    @Post('forgot')
    @HttpCode(HttpStatus.OK)
    async requestPasswordReset(
    @Body()
    dto: RequestPasswordResetDto) {
        const result = await this.passwordResetService.requestPasswordReset(dto.email);
        return {
            message: result.message,
        };
    }
    @Public()
    @Get('validate/:token')
    async validateToken(
    @Param('token')
    token: string) {
        const result = await this.passwordResetService.validateToken(token);
        if (!result.valid) {
            return {
                valid: false,
                message: 'Token inválido ou expirado',
            };
        }
        return {
            valid: true,
            email: result.email,
        };
    }
    @Public()
    @Throttle({ default: { limit: 5, ttl: 60000 } })
    @Post('reset')
    @HttpCode(HttpStatus.OK)
    async resetPassword(
    @Body()
    dto: ResetPasswordDto) {
        const result = await this.passwordResetService.resetPassword(dto.token, dto.newPassword);
        return {
            message: result.message,
        };
    }
}
