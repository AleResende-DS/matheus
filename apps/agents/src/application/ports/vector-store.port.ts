export interface UpsertLeafletDocumentInput {
    externalId: string;
    title?: string;
    drugName?: string;
    language?: string;
    source?: string;
    metadata?: Record<string, unknown>;
}
export interface UpsertLeafletChunkInput {
    chunkIndex: number;
    content: string;
    embedding: number[];
    tokenCount?: number;
    metadata?: Record<string, unknown>;
}
export interface LeafletChunkMatch {
    chunkId: number;
    documentId: number;
    title?: string;
    drugName?: string;
    content: string;
    distance: number;
    score: number;
    metadata?: Record<string, unknown>;
}
export interface VectorStorePort {
    ensureSchema(): Promise<void>;
    upsertDocument(input: UpsertLeafletDocumentInput): Promise<number>;
    upsertChunks(documentId: number, chunks: UpsertLeafletChunkInput[]): Promise<void>;
    similaritySearchByEmbedding(embedding: number[], topK: number): Promise<LeafletChunkMatch[]>;
}
