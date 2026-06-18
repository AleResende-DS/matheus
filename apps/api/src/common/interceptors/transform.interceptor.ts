import { Injectable, NestInterceptor, ExecutionContext, CallHandler, } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { NO_TRANSFORM_KEY } from '../decorators/no-transform.decorator';
export interface Response<T> {
    success: boolean;
    data: T;
    message?: string;
}
@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, Response<T>> {
    constructor(private readonly reflector: Reflector) { }
    intercept(context: ExecutionContext, next: CallHandler): Observable<Response<T>> {
        const noTransform = this.reflector.getAllAndOverride<boolean>(NO_TRANSFORM_KEY, [context.getHandler(), context.getClass()]);
        if (noTransform) {
            return next.handle() as any;
        }
        return next.handle().pipe(map((data) => ({
            success: true,
            data,
        })));
    }
}
