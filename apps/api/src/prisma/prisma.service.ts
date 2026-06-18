import { ForbiddenException, Injectable, OnModuleInit, OnModuleDestroy, } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { encryptField, decryptField } from '../common/encryption/field-encryption';
type UserWriteCapable = {
    user: {
        updateMany(args: {
            where: any;
            data: any;
        }): Promise<{
            count: number;
        }>;
    };
};
const CONSULTATION_ENCRYPTED_FIELDS = ['transcriptionText', 'relevantInfo'] as const;
const PATIENT_ENCRYPTED_FIELDS = ['aiSummary'] as const;
const PATIENT_JSON_ENCRYPTED_FIELDS = ['medicalData'] as const;
const DOCUMENT_ENCRYPTED_FIELDS = ['markdown'] as const;
const DOCUMENT_JSON_ENCRYPTED_FIELDS = ['content', 'structuredData'] as const;
const ENCRYPTION_CONFIG: Record<string, {
    stringFields: readonly string[];
    jsonFields?: readonly string[];
}> = {
    Consultation: { stringFields: CONSULTATION_ENCRYPTED_FIELDS },
    Patient: { stringFields: PATIENT_ENCRYPTED_FIELDS, jsonFields: PATIENT_JSON_ENCRYPTED_FIELDS },
    Document: { stringFields: DOCUMENT_ENCRYPTED_FIELDS, jsonFields: DOCUMENT_JSON_ENCRYPTED_FIELDS },
};
const WRITE_ACTIONS = new Set(['create', 'update', 'upsert', 'createMany', 'updateMany']);
const READ_ACTIONS = new Set([
    'findUnique', 'findUniqueOrThrow',
    'findFirst', 'findFirstOrThrow',
    'findMany',
]);
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
    constructor() {
        super({
            log: process.env.NODE_ENV === 'development'
                ? ['query', 'info', 'warn', 'error']
                : ['error'],
        });
    }
    async onModuleInit() {
        await this.$connect();
        this._registerEncryptionMiddleware();
    }
    private _registerEncryptionMiddleware() {
        (this as any).$use(async (params: any, next: any) => {
            const config = ENCRYPTION_CONFIG[params.model];
            if (config && WRITE_ACTIONS.has(params.action)) {
                if (params.action === 'upsert') {
                    for (const key of ['create', 'update'] as const) {
                        const sub = params.args?.[key];
                        if (sub && typeof sub === 'object') {
                            _encryptFields(sub as Record<string, unknown>, config.stringFields, config.jsonFields);
                        }
                    }
                }
                else {
                    const data = params.args?.data;
                    if (data && typeof data === 'object') {
                        const items = Array.isArray(data) ? data : [data];
                        for (const item of items) {
                            if (item && typeof item === 'object') {
                                _encryptFields(item as Record<string, unknown>, config.stringFields, config.jsonFields);
                            }
                        }
                    }
                }
            }
            const result = await next(params);
            if (config && READ_ACTIONS.has(params.action)) {
                if (Array.isArray(result)) {
                    for (const row of result) {
                        _decryptFields(row, config.stringFields, config.jsonFields);
                    }
                }
                else if (result && typeof result === 'object') {
                    _decryptFields(result as Record<string, unknown>, config.stringFields, config.jsonFields);
                }
            }
            return result;
        });
    }
    async onModuleDestroy() {
        await this.$disconnect();
    }
    excludeDeleted() {
        return { deletedAt: null };
    }
    paginate(page: number = 1, pageSize: number = 20) {
        const take = Math.min(pageSize, 100);
        const skip = (page - 1) * take;
        return { take, skip };
    }
    async assertUserWritable(tx: UserWriteCapable, userId: string): Promise<void> {
        const now = new Date();
        const live = await tx.user.updateMany({
            where: {
                id: userId,
                anonymizedAt: null,
                finalizationStartedAt: null,
                OR: [
                    { deletionScheduledAt: null },
                    { deletionScheduledAt: { gt: now } },
                ],
            },
            data: { updatedAt: now },
        });
        if (live.count === 0) {
            throw new ForbiddenException('Conta indisponível para edição (anonimizada, em finalização ou prazo expirado)');
        }
    }
    async fencedWrite<T>(userId: string, fn: (tx: any) => Promise<T>): Promise<T> {
        return this.$transaction(async (tx) => {
            await this.assertUserWritable(tx as unknown as UserWriteCapable, userId);
            return fn(tx);
        });
    }
}
function _encryptFields(data: Record<string, unknown>, stringFields: readonly string[], jsonFields: readonly string[] = []) {
    for (const field of stringFields) {
        if (field in data && typeof data[field] === 'string') {
            data[field] = encryptField(data[field] as string);
        }
    }
    for (const field of jsonFields) {
        if (field in data &&
            data[field] != null &&
            data[field] !== 'DbNull' &&
            typeof data[field] !== 'string') {
            const json = JSON.stringify(data[field]);
            data[field] = encryptField(json);
        }
    }
}
function _decryptFields(row: Record<string, unknown>, stringFields: readonly string[], jsonFields: readonly string[] = []) {
    for (const field of stringFields) {
        if (field in row && typeof row[field] === 'string') {
            row[field] = decryptField(row[field] as string);
        }
    }
    for (const field of jsonFields) {
        if (field in row && typeof row[field] === 'string') {
            const decrypted = decryptField(row[field] as string);
            if (decrypted && typeof decrypted === 'string') {
                try {
                    row[field] = JSON.parse(decrypted);
                }
                catch {
                    row[field] = decrypted;
                }
            }
        }
    }
}
