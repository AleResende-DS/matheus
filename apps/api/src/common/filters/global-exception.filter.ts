import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
type ErrorPayload = {
    success: false;
    message: string;
    error: {
        code: string;
        details?: unknown;
    };
    statusCode: number;
    timestamp: string;
    path: string;
};
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
    constructor(private readonly httpAdapterHost: HttpAdapterHost) { }
    catch(exception: unknown, host: ArgumentsHost) {
        const { httpAdapter } = this.httpAdapterHost;
        const ctx = host.switchToHttp();
        const request = ctx.getRequest<Request & {
            url?: string;
        }>();
        const response = ctx.getResponse();
        const path = (request as any)?.url || '';
        const { statusCode, message, code, details, } = this.normalizeException(exception);
        const payload: ErrorPayload = {
            success: false,
            message,
            error: {
                code,
                ...(details !== undefined ? { details } : {}),
            },
            statusCode,
            timestamp: new Date().toISOString(),
            path,
        };
        httpAdapter.reply(response, payload, statusCode);
    }
    private normalizeException(exception: unknown): {
        statusCode: number;
        message: string;
        code: string;
        details?: unknown;
    } {
        if (exception instanceof HttpException) {
            const statusCode = exception.getStatus();
            const response = exception.getResponse();
            const normalized = normalizeHttpExceptionResponse(response);
            const message = normalized.message || defaultMessageForStatus(statusCode);
            const details = normalized.details;
            return {
                statusCode,
                message,
                code: normalized.code || codeForStatus(statusCode),
                ...(details !== undefined ? { details } : {}),
            };
        }
        console.error('[GlobalExceptionFilter] Unhandled exception:', exception);
        return {
            statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
            message: 'Erro interno do servidor',
            code: codeForStatus(HttpStatus.INTERNAL_SERVER_ERROR),
        };
    }
}
function normalizeHttpExceptionResponse(response: unknown): {
    message?: string;
    details?: unknown;
    code?: string;
} {
    if (typeof response === 'string') {
        return { message: response };
    }
    if (!response || typeof response !== 'object') {
        return {};
    }
    const r = response as any;
    const rawMessage = r?.message;
    const rawCode = r?.code;
    if (Array.isArray(rawMessage)) {
        const message = rawMessage.filter(Boolean).join('; ');
        return {
            message: message || undefined,
            details: rawMessage,
            ...(typeof rawCode === 'string' ? { code: rawCode } : {}),
        };
    }
    if (typeof rawMessage === 'string') {
        return {
            message: rawMessage,
            ...(typeof rawCode === 'string' ? { code: rawCode } : {}),
        };
    }
    if (r?.error && typeof r.error === 'string') {
        return {
            message: r.error,
            details: r,
            ...(typeof rawCode === 'string' ? { code: rawCode } : {}),
        };
    }
    return {
        details: r,
        ...(typeof rawCode === 'string' ? { code: rawCode } : {}),
    };
}
function codeForStatus(status: number): string {
    switch (status) {
        case HttpStatus.BAD_REQUEST:
            return 'BAD_REQUEST';
        case HttpStatus.UNAUTHORIZED:
            return 'UNAUTHORIZED';
        case HttpStatus.FORBIDDEN:
            return 'FORBIDDEN';
        case HttpStatus.NOT_FOUND:
            return 'NOT_FOUND';
        case HttpStatus.CONFLICT:
            return 'CONFLICT';
        case HttpStatus.UNPROCESSABLE_ENTITY:
            return 'UNPROCESSABLE_ENTITY';
        case HttpStatus.TOO_MANY_REQUESTS:
            return 'TOO_MANY_REQUESTS';
        default:
            if (status >= 500)
                return 'INTERNAL_SERVER_ERROR';
            return 'ERROR';
    }
}
function defaultMessageForStatus(status: number): string {
    switch (status) {
        case HttpStatus.BAD_REQUEST:
            return 'Requisição inválida';
        case HttpStatus.UNAUTHORIZED:
            return 'Não autorizado';
        case HttpStatus.FORBIDDEN:
            return 'Acesso negado';
        case HttpStatus.NOT_FOUND:
            return 'Não encontrado';
        case HttpStatus.CONFLICT:
            return 'Conflito';
        case HttpStatus.UNPROCESSABLE_ENTITY:
            return 'Entidade inválida';
        case HttpStatus.TOO_MANY_REQUESTS:
            return 'Muitas requisições';
        default:
            if (status >= 500)
                return 'Erro interno do servidor';
            return 'Erro';
    }
}
