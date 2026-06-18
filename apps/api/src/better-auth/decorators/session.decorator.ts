import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { BetterAuthSession } from '../better-auth.service';
export const Session = createParamDecorator((data: unknown, ctx: ExecutionContext): BetterAuthSession | undefined => {
    const request = ctx.switchToHttp().getRequest();
    return request.session;
});
export const CurrentUser = createParamDecorator((data: unknown, ctx: ExecutionContext): BetterAuthSession['user'] | undefined => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
});
