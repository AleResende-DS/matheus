import { Injectable, CanActivate, ExecutionContext, ForbiddenException, UnauthorizedException, } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../common/decorators/public.decorator';
import { BetterAuthService, BetterAuthSession } from './better-auth.service';
import { PrismaService } from '../prisma/prisma.service';
const READ_ONLY_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const FINALIZATION_WRITE_ALLOWLIST = [
    'POST /api/user/me/cancel-deletion',
    'POST /user/me/cancel-deletion',
    'POST /api/auth/sign-out',
    'POST /auth/sign-out',
];
declare global {
    namespace Express {
        interface Request {
            session?: BetterAuthSession;
            user?: BetterAuthSession['user'];
        }
    }
}
@Injectable()
export class BetterAuthGuard implements CanActivate {
    constructor(private reflector: Reflector, private betterAuthService: BetterAuthService, private prisma: PrismaService) { }
    async canActivate(context: ExecutionContext): Promise<boolean> {
        const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);
        if (isPublic) {
            return true;
        }
        const request = context.switchToHttp().getRequest();
        const sessionData = await this.betterAuthService.getSessionFromRequest(request);
        if (!sessionData) {
            throw new UnauthorizedException('Sessão inválida ou expirada');
        }
        if (!sessionData.user.isActive) {
            throw new UnauthorizedException('Usuário desativado');
        }
        if (sessionData.user.deletedAt) {
            throw new UnauthorizedException('Usuário removido');
        }
        const method: string = request.method || 'GET';
        const url: string = request.originalUrl || request.url || '';
        const routeKey = `${method} ${url.split('?')[0]}`;
        const isAllowlisted = FINALIZATION_WRITE_ALLOWLIST.some((prefix) => routeKey.startsWith(prefix));
        if (!isAllowlisted) {
            const state = await this.prisma.user.findUnique({
                where: { id: sessionData.user.id },
                select: {
                    finalizationStartedAt: true,
                    anonymizedAt: true,
                    deletionScheduledAt: true,
                },
            });
            if (state?.anonymizedAt) {
                throw new UnauthorizedException('Usuário removido');
            }
            if (state?.finalizationStartedAt) {
                throw new ForbiddenException('Sua conta está sendo anonimizada; acesso bloqueado.');
            }
            if (state?.deletionScheduledAt &&
                state.deletionScheduledAt.getTime() <= Date.now()) {
                throw new ForbiddenException('Prazo de 14 dias expirado; a conta aguarda anonimização.');
            }
        }
        void READ_ONLY_METHODS;
        request.session = sessionData;
        request.user = sessionData.user;
        return true;
    }
}
