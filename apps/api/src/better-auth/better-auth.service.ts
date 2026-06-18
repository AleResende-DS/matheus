import { Injectable } from '@nestjs/common';
import { auth } from '../lib/auth';
export interface BetterAuthSession {
    session: {
        id: string;
        userId: string;
        token: string;
        expiresAt: Date;
        ipAddress?: string;
        userAgent?: string;
        createdAt: Date;
        updatedAt: Date;
    };
    user: {
        id: string;
        name: string;
        email: string;
        emailVerified: boolean;
        image?: string;
        phone?: string;
        crm?: string;
        specialty?: string;
        subSpecialty?: string;
        photo?: string;
        isActive: boolean;
        deletedAt?: Date;
        createdAt: Date;
        updatedAt: Date;
    };
}
@Injectable()
export class BetterAuthService {
    async getSession(headers: Headers): Promise<BetterAuthSession | null> {
        try {
            const session = await auth.api.getSession({ headers });
            return session as BetterAuthSession | null;
        }
        catch (error) {
            console.error('Error getting session:', error);
            return null;
        }
    }
    async getSessionFromRequest(req: {
        headers: Record<string, string | string[] | undefined>;
    }): Promise<BetterAuthSession | null> {
        const headers = new Headers();
        for (const [key, value] of Object.entries(req.headers)) {
            if (value) {
                headers.set(key, Array.isArray(value) ? value.join(', ') : value);
            }
        }
        return this.getSession(headers);
    }
}
