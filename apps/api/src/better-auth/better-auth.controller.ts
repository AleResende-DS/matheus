import { All, Controller, Logger, Req, Res } from '@nestjs/common';
import { Request, Response } from 'express';
import { auth } from '../lib/auth';
import { Public } from '../common/decorators/public.decorator';
import { PrismaService } from '../prisma/prisma.service';
@Controller('auth')
export class BetterAuthController {
    private readonly logger = new Logger(BetterAuthController.name);
    constructor(private readonly prisma: PrismaService) { }
    @Public()
    @All('*')
    async handleAuth(
    @Req()
    req: Request, 
    @Res()
    res: Response) {
        const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'http';
        const host = req.headers['x-forwarded-host'] || req.get('host') || 'localhost:3333';
        const url = new URL(req.originalUrl, `${protocol}://${host}`);
        const headers = new Headers();
        for (const [key, value] of Object.entries(req.headers)) {
            if (value && key !== 'host') {
                headers.set(key, Array.isArray(value) ? value.join(', ') : value);
            }
        }
        if (!['GET', 'HEAD'].includes(req.method) && !headers.has('content-type')) {
            headers.set('content-type', 'application/json');
        }
        let body: string | undefined;
        if (!['GET', 'HEAD'].includes(req.method)) {
            body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
        }
        const webRequest = new Request(url.toString(), {
            method: req.method,
            headers,
            body,
        });
        try {
            const response = await auth.handler(webRequest);
            response.headers.forEach((value, key) => {
                if (!['content-length', 'transfer-encoding'].includes(key.toLowerCase())) {
                    res.setHeader(key, value);
                }
            });
            if (response.status >= 300 && response.status < 400) {
                const location = response.headers.get('location');
                if (location) {
                    return res.redirect(response.status, location);
                }
            }
            res.status(response.status);
            const bodyText = await response.text();
            if (!bodyText) {
                return res.end();
            }
            const contentType = response.headers.get('content-type');
            if (contentType?.includes('application/json')) {
                try {
                    const jsonBody = JSON.parse(bodyText);
                    const isGetSession = /\/api\/auth\/get-session\b/.test(url.pathname);
                    if (isGetSession &&
                        jsonBody &&
                        typeof jsonBody === 'object' &&
                        jsonBody.user?.id) {
                        const u = await this.prisma.user.findUnique({
                            where: { id: jsonBody.user.id },
                            select: {
                                anonymizedAt: true,
                                finalizationStartedAt: true,
                                deletionScheduledAt: true,
                            },
                        });
                        const pastCutoff = !!u?.deletionScheduledAt &&
                            u.deletionScheduledAt.getTime() <= Date.now();
                        if (u?.anonymizedAt || u?.finalizationStartedAt || pastCutoff) {
                            return res.json(null);
                        }
                    }
                    return res.json(jsonBody);
                }
                catch {
                    return res.send(bodyText);
                }
            }
            return res.send(bodyText);
        }
        catch (error) {
            this.logger.error('BetterAuth handler error', error instanceof Error ? error.stack : String(error));
            res.status(500).json({ error: 'Authentication error' });
        }
    }
}
