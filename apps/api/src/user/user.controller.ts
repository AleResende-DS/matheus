import { Controller, Get, Patch, Post, Body, UseInterceptors, UploadedFile, BadRequestException, } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { UserService } from './user.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { FileInterceptor } from '@nestjs/platform-express';
import { SkipSubscriptionCheck } from '../billing/guards/subscription.guard';
@ApiTags('users')
@ApiBearerAuth()
@Controller('user')
@SkipSubscriptionCheck()
export class UserController {
    constructor(private readonly userService: UserService) { }
    @Get('is-admin')
    @ApiOperation({ summary: 'Verificar se o usuário logado é admin' })
    isAdmin(
    @CurrentUser('email')
    email: string) {
        return { isAdmin: this.userService.isAdmin(email) };
    }
    @Get('profile')
    @ApiOperation({ summary: 'Obter perfil do usuário logado' })
    getProfile(
    @CurrentUser('id')
    userId: string) {
        return this.userService.getProfile(userId);
    }
    @Patch('profile')
    @ApiOperation({ summary: 'Atualizar perfil do usuário' })
    updateProfile(
    @CurrentUser('id')
    userId: string, 
    @Body()
    dto: UpdateUserDto) {
        return this.userService.updateProfile(userId, dto);
    }
    @Post('photo')
    @UseInterceptors(FileInterceptor('file', {
        limits: { fileSize: 5 * 1024 * 1024 },
        fileFilter: (_req, file, cb) => {
            const allowed = ['image/png', 'image/jpeg', 'image/webp'];
            if (!allowed.includes(file.mimetype)) {
                return cb(new BadRequestException('Formato inválido. Use PNG, JPG ou WEBP.'), false);
            }
            cb(null, true);
        },
    }))
    @ApiOperation({ summary: 'Fazer upload da foto de perfil do usuário' })
    async uploadPhoto(
    @CurrentUser('id')
    userId: string, 
    @UploadedFile()
    file: any) {
        if (!file) {
            throw new BadRequestException('Envie um arquivo de imagem.');
        }
        return this.userService.updatePhoto(userId, file);
    }
    @Post('change-password')
    @ApiOperation({ summary: 'Alterar senha do usuário' })
    changePassword(
    @CurrentUser('id')
    userId: string, 
    @Body()
    dto: ChangePasswordDto) {
        return this.userService.changePassword(userId, dto);
    }
}
