import * as crypto from 'crypto';
const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;
const PREFIX = 'ENC:v1:';
let cachedKey: Buffer | null | undefined;
function resolveKey(): Buffer | null {
    if (cachedKey !== undefined)
        return cachedKey;
    const keyHex = process.env.FIELD_ENCRYPTION_KEY;
    if (!keyHex) {
        if (process.env.NODE_ENV === 'production') {
            throw new Error('[FieldEncryption] FIELD_ENCRYPTION_KEY is required in production. ' +
                'Set it to a 64-character hex string (32 bytes).');
        }
        cachedKey = null;
        return null;
    }
    const buf = Buffer.from(keyHex, 'hex');
    if (buf.length !== 32) {
        throw new Error('[FieldEncryption] FIELD_ENCRYPTION_KEY must be exactly 64 hex chars (32 bytes). ' +
            `Got ${keyHex.length} chars.`);
    }
    cachedKey = buf;
    return cachedKey;
}
export function encryptField(value: string | null | undefined): string | null | undefined {
    if (!value)
        return value;
    const key = resolveKey();
    if (!key)
        return value;
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv, {
        authTagLength: AUTH_TAG_LENGTH,
    } as any);
    const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();
    return (PREFIX +
        iv.toString('hex') +
        ':' +
        authTag.toString('hex') +
        ':' +
        encrypted.toString('hex'));
}
export function decryptField(value: string | null | undefined): string | null | undefined {
    if (!value)
        return value;
    if (!value.startsWith(PREFIX))
        return value;
    const key = resolveKey();
    if (!key) {
        if (process.env.NODE_ENV === 'production') {
            throw new Error('[FieldEncryption] Cannot decrypt: FIELD_ENCRYPTION_KEY is not set but encrypted data was found.');
        }
        console.warn('[FieldEncryption] Encrypted data found but FIELD_ENCRYPTION_KEY is not set. Returning raw value.');
        return value;
    }
    try {
        const payload = value.slice(PREFIX.length);
        const parts = payload.split(':');
        if (parts.length !== 3)
            return value;
        const iv = Buffer.from(parts[0], 'hex');
        const authTag = Buffer.from(parts[1], 'hex');
        const ciphertext = Buffer.from(parts[2], 'hex');
        const decipher = crypto.createDecipheriv(ALGORITHM, key, iv, {
            authTagLength: AUTH_TAG_LENGTH,
        } as any);
        decipher.setAuthTag(authTag);
        const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
        return decrypted.toString('utf8');
    }
    catch (err) {
        console.error('[FieldEncryption] Decryption failed — wrong key or corrupted data.', err);
        return value;
    }
}
