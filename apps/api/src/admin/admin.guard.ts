import { Injectable, CanActivate, ExecutionContext, ForbiddenException, Logger, } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
@Injectable()
export class AdminGuard implements CanActivate {
    private readonly logger = new Logger(AdminGuard.name);
    private readonly adminEmails: string[];
    constructor(private configService: ConfigService) {
        const raw = this.configService.get<string>('ADMIN_ALLOWED_EMAILS', '');
        this.adminEmails = raw
            .split(',')
            .map((e) => e.trim().toLowerCase())
            .filter(Boolean);
    }
    canActivate(context: ExecutionContext): boolean {
        const request = context.switchToHttp().getRequest();
        const userEmail = request.user?.email?.toLowerCase();
        if (!userEmail || !this.adminEmails.includes(userEmail)) {
            this.logger.warn(`Admin access denied for: ${userEmail || 'unknown'}`);
            throw new ForbiddenException('Admin access required');
        }
        return true;
    }
}
