import { Injectable, CanActivate, ExecutionContext, ForbiddenException, Logger, SetMetadata, } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { TrialService } from '../services/trial.service';
export const SKIP_SUBSCRIPTION_CHECK = 'skipSubscriptionCheck';
export const SkipSubscriptionCheck = () => SetMetadata(SKIP_SUBSCRIPTION_CHECK, true);
@Injectable()
export class SubscriptionGuard implements CanActivate {
    private readonly logger = new Logger(SubscriptionGuard.name);
    constructor(private reflector: Reflector, private trialService: TrialService) { }
    async canActivate(context: ExecutionContext): Promise<boolean> {
        const skipCheck = this.reflector.getAllAndOverride<boolean>(SKIP_SUBSCRIPTION_CHECK, [
            context.getHandler(),
            context.getClass(),
        ]);
        if (skipCheck)
            return true;
        const request = context.switchToHttp().getRequest();
        const userId = request.user?.id || request.userId;
        if (!userId)
            return true;
        const method = request.method;
        if (method === 'GET' || method === 'OPTIONS' || method === 'HEAD')
            return true;
        try {
            const trialStatus = await this.trialService.getTrialStatus(userId);
            if (!trialStatus.canCreateConsultation) {
                this.logger.warn(`Subscription blocked for user ${userId}: phase=${trialStatus.phase}, ` +
                    `consultations=${trialStatus.consultationsUsed}, blocked=${trialStatus.isBlocked}`);
                throw new ForbiddenException({
                    message: 'Subscription or trial limit reached',
                    code: 'SUBSCRIPTION_BLOCKED',
                    trial: {
                        phase: trialStatus.phase,
                        consultationsUsed: trialStatus.consultationsUsed,
                        consultationsLimit: trialStatus.consultationsLimit,
                        isBlocked: trialStatus.isBlocked,
                    },
                });
            }
            return true;
        }
        catch (error) {
            if (error instanceof ForbiddenException)
                throw error;
            this.logger.error(`Error checking subscription status for user ${userId}: ${error}`);
            return false;
        }
    }
}
