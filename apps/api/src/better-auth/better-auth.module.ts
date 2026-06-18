import { Global, Module } from '@nestjs/common';
import { BetterAuthController } from './better-auth.controller';
import { BetterAuthGuard } from './better-auth.guard';
import { BetterAuthService } from './better-auth.service';
import { PasswordResetController } from './password-reset.controller';
import { PasswordResetService } from './password-reset.service';
@Global()
@Module({
    controllers: [BetterAuthController, PasswordResetController],
    providers: [BetterAuthGuard, BetterAuthService, PasswordResetService],
    exports: [BetterAuthGuard, BetterAuthService, PasswordResetService],
})
export class BetterAuthModule {
}
