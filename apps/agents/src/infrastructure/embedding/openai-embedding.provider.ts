import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { EmbeddingProviderPort } from '../../application/ports/embedding-provider.port';
@Injectable()
export class OpenAiEmbeddingProvider implements EmbeddingProviderPort {
    private readonly client: OpenAI | null;
    private readonly model: string;
    readonly dimensions: number;
    constructor(private readonly config: ConfigService) {
        const apiKey = this.config.get<string>('OPENAI_API_KEY');
        this.client = apiKey ? new OpenAI({ apiKey }) : null;
        this.model = this.config.get<string>('OPENAI_EMBEDDINGS_MODEL') || 'text-embedding-3-small';
        const dimsRaw = this.config.get<string>('VECTOR_DIMENSIONS');
        const dims = dimsRaw ? Number(dimsRaw) : NaN;
        this.dimensions = Number.isFinite(dims) && dims > 0 ? dims : 1536;
    }
    async embedQuery(text: string): Promise<number[]> {
        const [vector] = await this.embedTexts([text]);
        return vector;
    }
    async embedTexts(texts: string[]): Promise<number[][]> {
        if (!texts.length)
            return [];
        if (!this.client) {
            throw new Error('OPENAI_API_KEY is not configured for agents embeddings');
        }
        const input = texts.map((t) => sanitizeEmbeddingInput(t));
        const response = await this.client.embeddings.create({
            model: this.model,
            input,
        });
        const vectors = response.data.map((d) => d.embedding);
        return vectors;
    }
}
function sanitizeEmbeddingInput(text: string): string {
    return text
        .replace(/\u0000/g, '')
        .replace(/\r\n/g, '\n')
        .trim()
        .slice(0, 12000);
}
