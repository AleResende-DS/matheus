import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { getGooglePublicKey } from 'better-auth/social-providers';
import { PrismaClient } from '@prisma/client';
import { Resend } from 'resend';
import { config } from 'dotenv';
import { resolve } from 'path';
import { decodeProtectedHeader, jwtVerify } from 'jose';
config({ path: resolve(__dirname, '../../../../.env') });
if (!process.env.BETTER_AUTH_SECRET) {
    throw new Error('BETTER_AUTH_SECRET environment variable is required');
}
const prisma = new PrismaClient();
export const auth = betterAuth({
    baseURL: process.env.BETTER_AUTH_URL || 'http://localhost:3333',
    basePath: '/api/auth',
    secret: process.env.BETTER_AUTH_SECRET,
    database: prismaAdapter(prisma, {
        provider: 'postgresql',
    }),
    emailAndPassword: {
        enabled: true,
        minPasswordLength: 8,
        maxPasswordLength: 128,
        requireEmailVerification: process.env.NODE_ENV === 'production',
    },
    emailVerification: {
        sendVerificationEmail: async ({ user, url }) => {
            if (process.env.NODE_ENV !== 'production')
                return;
            const apiKey = process.env.RESEND_API_KEY;
            if (!apiKey)
                return;
            const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:3100').split(',')[0].trim();
            const verifyUrl = new URL(url);
            const callbackURL = verifyUrl.searchParams.get('callbackURL');
            if (!callbackURL || callbackURL === '/') {
                verifyUrl.searchParams.set('callbackURL', `${frontendUrl}/login?verified=true`);
            }
            const fixedUrl = verifyUrl.toString();
            const resend = new Resend(apiKey);
            const fromName = process.env.EMAIL_FROM_NAME || 'YourBrand';
            const fromEmail = process.env.EMAIL_FROM || 'noreply@your-domain.com';
            await resend.emails.send({
                from: `${fromName} <${fromEmail}>`,
                to: [user.email],
                subject: 'Confirme seu email - YourBrand',
                html: getEmailVerificationTemplate(user.name, fixedUrl),
                text: `Olá ${user.name}, confirme seu email acessando: ${fixedUrl}`,
            });
        },
        autoSignInAfterVerification: true,
        sendOnSignUp: true,
        expiresIn: 60 * 60 * 24,
    },
    socialProviders: {
        google: {
            clientId: process.env.GOOGLE_CLIENT_ID || '',
            clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
            prompt: 'select_account',
            verifyIdToken: async (token, nonce) => {
                const acceptedAudiences = [
                    process.env.GOOGLE_CLIENT_ID,
                    process.env.GOOGLE_IOS_CLIENT_ID,
                ].filter((value): value is string => Boolean(value));
                if (acceptedAudiences.length === 0)
                    return false;
                try {
                    const { kid, alg } = decodeProtectedHeader(token);
                    if (!kid || !alg)
                        return false;
                    const { payload } = await jwtVerify(token, await getGooglePublicKey(kid), {
                        algorithms: [alg],
                        issuer: ['https://accounts.google.com', 'accounts.google.com'],
                        audience: acceptedAudiences,
                        maxTokenAge: '1h',
                    });
                    if (nonce && payload.nonce !== nonce)
                        return false;
                    return true;
                }
                catch {
                    return false;
                }
            },
        },
        apple: {
            clientId: process.env.APPLE_CLIENT_ID || '',
            clientSecret: process.env.APPLE_CLIENT_SECRET || '',
            appBundleIdentifier: process.env.APPLE_APP_BUNDLE_ID,
            audience: [
                process.env.APPLE_CLIENT_ID,
                process.env.APPLE_APP_BUNDLE_ID,
            ].filter((value): value is string => Boolean(value)),
        },
    },
    account: {
        accountLinking: {
            enabled: true,
            trustedProviders: ['google', 'apple'],
        },
    },
    user: {
        modelName: 'user',
        additionalFields: {
            gender: {
                type: 'string',
                required: false,
            },
            phone: {
                type: 'string',
                required: false,
            },
            crm: {
                type: 'string',
                required: false,
            },
            rqe: {
                type: 'string',
                required: false,
            },
            specialty: {
                type: 'string',
                required: false,
            },
            subSpecialty: {
                type: 'string',
                required: false,
            },
            photo: {
                type: 'string',
                required: false,
            },
            isActive: {
                type: 'boolean',
                required: false,
                defaultValue: true,
            },
            deletedAt: {
                type: 'date',
                required: false,
            },
        },
    },
    session: {
        modelName: 'session',
        expiresIn: 60 * 60 * 24 * 30,
        updateAge: 60 * 60 * 24,
    },
    trustedOrigins: [
        'https://appleid.apple.com',
        ...(process.env.FRONTEND_URL
            ? process.env.FRONTEND_URL.split(',').map(url => url.trim())
            : ['http://localhost:3100']),
        process.env.BETTER_AUTH_URL || 'http://localhost:3333',
    ].filter(Boolean) as string[],
    databaseHooks: {
        session: {
            create: {
                before: async (session) => {
                    const targetUserId = (session as {
                        userId?: string;
                    }).userId;
                    if (!targetUserId)
                        return { data: session };
                    const user = await prisma.user.findUnique({
                        where: { id: targetUserId },
                        select: {
                            anonymizedAt: true,
                            finalizationStartedAt: true,
                            deletionScheduledAt: true,
                        },
                    });
                    const pastCutoff = !!user?.deletionScheduledAt &&
                        user.deletionScheduledAt.getTime() <= Date.now();
                    if (user?.anonymizedAt ||
                        user?.finalizationStartedAt ||
                        pastCutoff) {
                        throw new Error('Conta indisponível. Solicitação de exclusão em andamento ou prazo expirado.');
                    }
                    return { data: session };
                },
            },
        },
        user: {
            create: {
                after: async (user) => {
                    const { randomBytes } = await import('crypto');
                    const referralCode = `DR-${randomBytes(3).toString('hex').toUpperCase()}`;
                    await Promise.allSettled([
                        prisma.user.update({
                            where: { id: user.id },
                            data: { referralCode },
                        }).catch((error) => {
                            console.error('Failed to generate referral code for user:', user.id, error);
                        }),
                        prisma.userBilling.create({ data: { id: user.id } }).catch((error) => {
                            console.error('Failed to create billing record for user:', user.id, error);
                        }),
                        prisma.userConsent.create({
                            data: {
                                userId: user.id,
                                termsVersion: 1,
                                privacyVersion: 1,
                                acceptedAt: new Date(),
                            },
                        }).catch((error) => {
                            console.error('Failed to record consent for user:', user.id, error);
                        }),
                    ]);
                },
            },
        },
    },
    advanced: {
        cookiePrefix: 'yourbrand',
        useSecureCookies: process.env.NODE_ENV === 'production',
        crossSubDomainCookies: process.env.COOKIE_DOMAIN
            ? {
                enabled: true,
                domain: process.env.COOKIE_DOMAIN,
            }
            : undefined,
        defaultCookieAttributes: {
            sameSite: 'lax' as const,
        },
    },
});
export type Auth = typeof auth;
function getEmailVerificationTemplate(name: string, url: string): string {
    return `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Confirme seu email - YourBrand</title>
</head>
<body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f7fa;">
  <table role="presentation" style="width: 100%; border-collapse: collapse;">
    <tr>
      <td align="center" style="padding: 40px 0;">
        <table role="presentation" style="width: 600px; max-width: 100%; border-collapse: collapse; background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
          <tr>
            <td style="padding: 40px 40px 20px; text-align: center; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border-radius: 12px 12px 0 0;">
              <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 700;">🩺 YourBrand</h1>
              <p style="margin: 10px 0 0; color: rgba(255,255,255,0.9); font-size: 14px;">Prontuário Eletrônico Inteligente</p>
            </td>
          </tr>
          <tr>
            <td style="padding: 40px;">
              <h2 style="margin: 0 0 20px; color: #1a202c; font-size: 24px; font-weight: 600;">Confirme seu email</h2>
              <p style="margin: 0 0 20px; color: #4a5568; font-size: 16px; line-height: 1.6;">Olá ${name},</p>
              <p style="margin: 0 0 30px; color: #4a5568; font-size: 16px; line-height: 1.6;">
                Obrigado por se cadastrar no YourBrand. Clique no botão abaixo para confirmar seu email e ativar sua conta.
              </p>
              <div style="text-align: center; margin: 30px 0;">
                <a href="${url}" style="display: inline-block; padding: 16px 40px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #ffffff; text-decoration: none; border-radius: 8px; font-size: 16px; font-weight: 600; box-shadow: 0 4px 14px rgba(102, 126, 234, 0.4);">
                  Confirmar email
                </a>
              </div>
              <p style="margin: 20px 0 0; color: #a0aec0; font-size: 14px; line-height: 1.6;">
                Se o botão não funcionar, copie e cole este link no seu navegador:
              </p>
              <p style="margin: 10px 0 0; word-break: break-all;">
                <a href="${url}" style="color: #667eea; font-size: 14px;">${url}</a>
              </p>
              <p style="margin: 30px 0 0; color: #a0aec0; font-size: 14px;">
                Este link expira em 24 horas. Se você não criou uma conta, ignore este email.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding: 30px 40px; background-color: #f7fafc; border-radius: 0 0 12px 12px; text-align: center;">
              <p style="margin: 0; color: #a0aec0; font-size: 12px;">© ${new Date().getFullYear()} YourBrand. Todos os direitos reservados.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
