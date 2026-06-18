import { Inject, Injectable } from '@nestjs/common';
import { EmbeddingProviderPort } from '../ports/embedding-provider.port';
import { VectorStorePort } from '../ports/vector-store.port';
import { chunkText } from '../utils/text-chunker';
import { EMBEDDING_PROVIDER, VECTOR_STORE } from '../tokens';
export interface IngestLeafletInput {
    externalId: string;
    title?: string;
    drugName?: string;
    language?: string;
    source?: string;
    content: string;
    metadata?: Record<string, unknown>;
    chunking?: {
        maxChars?: number;
        overlapChars?: number;
    };
}
export interface IngestLeafletResult {
    documentId: number;
    chunksIngested: number;
}
@Injectable()
export class IngestLeafletUseCase {
    constructor(
    @Inject(VECTOR_STORE)
    private readonly vectorStore: VectorStorePort, 
    @Inject(EMBEDDING_PROVIDER)
    private readonly embeddings: EmbeddingProviderPort) { }
    async execute(input: IngestLeafletInput): Promise<IngestLeafletResult> {
        await this.vectorStore.ensureSchema();
        const documentId = await this.vectorStore.upsertDocument({
            externalId: input.externalId,
            title: input.title,
            drugName: input.drugName,
            language: input.language,
            source: input.source,
            metadata: input.metadata,
        });
        const chunks = chunkText(input.content, {
            maxChars: input.chunking?.maxChars ?? 1800,
            overlapChars: input.chunking?.overlapChars ?? 200,
        });
        const embeddings = await this.embeddings.embedTexts(chunks);
        await this.vectorStore.upsertChunks(documentId, chunks.map((content, idx) => ({
            chunkIndex: idx,
            content,
            embedding: embeddings[idx],
        })));
        return { documentId, chunksIngested: chunks.length };
    }
}
