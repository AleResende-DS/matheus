import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { v4 as uuidv4 } from 'uuid';
@Injectable()
export class StorageService {
    private readonly logger = new Logger(StorageService.name);
    private s3Client: S3Client | null = null;
    private bucketName: string;
    private isDevelopment: boolean;
    private devStorage: Map<string, {
        data: Buffer;
        contentType: string;
    }> = new Map();
    constructor(private configService: ConfigService) {
        const endpoint = this.configService.get<string>('B2_ENDPOINT');
        const accessKeyId = this.configService.get<string>('B2_ACCESS_KEY_ID');
        const secretAccessKey = this.configService.get<string>('B2_SECRET_ACCESS_KEY');
        this.bucketName = this.configService.get<string>('B2_BUCKET_NAME') || 'yourbrand';
        this.isDevelopment = this.configService.get<string>('NODE_ENV') !== 'production';
        if (endpoint && accessKeyId && secretAccessKey) {
            this.s3Client = new S3Client({
                endpoint,
                region: 'us-west-000',
                credentials: {
                    accessKeyId,
                    secretAccessKey,
                },
            });
            this.logger.log('Storage service initialized with B2 backend');
        }
        else if (this.isDevelopment) {
            this.logger.warn('B2 storage not configured. Using in-memory storage for development. ' +
                'Configure B2_ENDPOINT, B2_ACCESS_KEY_ID, and B2_SECRET_ACCESS_KEY for production.');
        }
        else {
            this.logger.error('B2 storage not configured in production! Documents will not be stored.');
        }
    }
    isConfigured(): boolean {
        return this.s3Client !== null;
    }
    async uploadFile(file: Buffer, clinicId: string, folder: string, filename: string, contentType: string): Promise<string> {
        const key = `${clinicId}/${folder}/${uuidv4()}-${filename}`;
        if (!this.s3Client) {
            if (this.isDevelopment) {
                this.logger.debug(`[Dev Mode] Storing file in memory: ${key}`);
                this.devStorage.set(key, { data: file, contentType });
                return key;
            }
            this.logger.error('Storage client not initialized. Please configure B2_ENDPOINT, B2_ACCESS_KEY_ID, and B2_SECRET_ACCESS_KEY environment variables.');
            throw new Error('Serviço de armazenamento não configurado. Configure as variáveis de ambiente B2_ENDPOINT, B2_ACCESS_KEY_ID e B2_SECRET_ACCESS_KEY.');
        }
        try {
            await this.s3Client.send(new PutObjectCommand({
                Bucket: this.bucketName,
                Key: key,
                Body: file,
                ContentType: contentType,
            }));
            return key;
        }
        catch (error) {
            this.logger.error('Failed to upload file', error);
            throw error;
        }
    }
    async getSignedUrl(key: string, expiresIn: number = 3600): Promise<string> {
        if (!this.s3Client) {
            if (this.isDevelopment) {
                const stored = this.devStorage.get(key);
                if (stored) {
                    const base64 = stored.data.toString('base64');
                    this.logger.debug(`[Dev Mode] Generating data URL for: ${key}`);
                    return `data:${stored.contentType};base64,${base64}`;
                }
                throw new Error(`Arquivo não encontrado: ${key}`);
            }
            this.logger.error('Storage client not initialized when trying to get signed URL');
            throw new Error('Serviço de armazenamento não configurado. Configure as variáveis de ambiente B2.');
        }
        try {
            const command = new GetObjectCommand({
                Bucket: this.bucketName,
                Key: key,
            });
            return getSignedUrl(this.s3Client, command, { expiresIn });
        }
        catch (error) {
            this.logger.error('Failed to get signed URL', error);
            throw error;
        }
    }
    async deleteFile(key: string): Promise<void> {
        if (!this.s3Client) {
            if (this.isDevelopment) {
                this.logger.debug(`[Dev Mode] Deleting file from memory: ${key}`);
                this.devStorage.delete(key);
                return;
            }
            this.logger.error('Storage client not initialized when trying to delete file');
            throw new Error('Serviço de armazenamento não configurado. Configure as variáveis de ambiente B2.');
        }
        try {
            await this.s3Client.send(new DeleteObjectCommand({
                Bucket: this.bucketName,
                Key: key,
            }));
        }
        catch (error) {
            this.logger.error('Failed to delete file', error);
            throw error;
        }
    }
    async uploadAudio(audioBuffer: Buffer, clinicId: string, consultationId: string): Promise<string> {
        return this.uploadFile(audioBuffer, clinicId, 'audio', `${consultationId}.webm`, 'audio/webm');
    }
    async uploadDocument(documentBuffer: Buffer, clinicId: string, filename: string, contentType: string = 'application/pdf'): Promise<string> {
        return this.uploadFile(documentBuffer, clinicId, 'documents', filename, contentType);
    }
}
