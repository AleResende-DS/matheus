import { Inject, Injectable } from '@nestjs/common';
import { AgentReference } from '@yourbrand/shared';
import { EmbeddingProviderPort } from '../ports/embedding-provider.port';
import { VectorStorePort } from '../ports/vector-store.port';
import { EMBEDDING_PROVIDER, VECTOR_STORE } from '../tokens';
export interface RetrieveLeafletChunksInput {
    query: string;
    topK?: number;
}
@Injectable()
export class RetrieveLeafletChunksUseCase {
    constructor(
    @Inject(VECTOR_STORE)
    private readonly vectorStore: VectorStorePort, 
    @Inject(EMBEDDING_PROVIDER)
    private readonly embeddings: EmbeddingProviderPort) { }
    async execute(input: RetrieveLeafletChunksInput): Promise<AgentReference[]> {
        await this.vectorStore.ensureSchema();
        const embedding = await this.embeddings.embedQuery(input.query);
        const matches = await this.vectorStore.similaritySearchByEmbedding(embedding, input.topK ?? 6);
        return matches.map((m) => ({
            source: 'rag',
            title: m.title || m.drugName || 'Bula/Folheto',
            snippet: m.content,
            score: m.score,
            metadata: {
                chunkId: m.chunkId,
                documentId: m.documentId,
                distance: m.distance,
                drugName: m.drugName,
            },
        }));
    }
}
