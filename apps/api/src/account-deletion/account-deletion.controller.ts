import { Body, Controller, Delete, Headers, HttpCode, HttpStatus, Ip, Post, } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AccountDeletionService } from './account-deletion.service';
import { RequestDeletionDto } from './dto/request-deletion.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { SkipSubscriptionCheck } from '../billing/guards/subscription.guard';
@ApiTags('users')
@ApiBearerAuth()
@Controller('user/me')
@SkipSubscriptionCheck()
export class AccountDeletionController {
    constructor(private readonly service: AccountDeletionService) { }
    @Delete()
    @HttpCode(HttpStatus.OK)
    @ApiOperation({
        summary: 'Solicitar exclusão da conta (marca para anonimização após 14 dias)',
    })
    async requestDeletion(
    @CurrentUser('id')
    userId: string, 
    @Body()
    dto: RequestDeletionDto, 
    @Ip()
    ipAddress: string, 
    @Headers('user-agent')
    userAgent: string) {
        return this.service.requestDeletion(userId, dto, ipAddress, userAgent);
    }
    @Post('cancel-deletion')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({
        summary: 'Cancelar solicitação de exclusão da conta (dentro da janela de 14 dias)',
    })
    async cancelDeletion(
    @CurrentUser('id')
    userId: string, 
    @Ip()
    ipAddress: string, 
    @Headers('user-agent')
    userAgent: string) {
        return this.service.cancelDeletion(userId, ipAddress, userAgent);
    }
}
