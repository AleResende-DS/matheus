import { Inject, Injectable } from '@nestjs/common';
import { Pool } from 'pg';
import { LeafletChunkMatch, UpsertLeafletChunkInput, UpsertLeafletDocumentInput, VectorStorePort, } from '../../application/ports/vector-store.port';
import { PGVECTOR_POOL } from './pgvector.tokens';
import { PgVectorSchemaService } from './pgvector.schema.service';
@Injectable()
export class PgVectorStore implements VectorStorePort {
    constructor(
    @Inject(PGVECTOR_POOL)
    private readonly pool: Pool, private readonly schema: PgVectorSchemaService) { }
    async ensureSchema(): Promise<void> {
        await this.schema.ensureSchema();
    }
    async upsertDocument(input: UpsertLeafletDocumentInput): Promise<number> {
        await this.ensureSchema();
        const result = await this.pool.query<{
            id: string;
        }>(`
        INSERT INTO leaflet_documents (external_id, title, drug_name, language, source, metadata)
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (external_id)
        DO UPDATE SET
          title = EXCLUDED.title,
          drug_name = EXCLUDED.drug_name,
          language = EXCLUDED.language,
          source = EXCLUDED.source,
          metadata = EXCLUDED.metadata,
          updated_at = NOW()
        RETURNING id;
      `, [
            input.externalId,
            input.title || null,
            input.drugName || null,
            input.language || null,
            input.source || null,
            input.metadata || null,
        ]);
        const id = Number(result.rows[0]?.id);
        return id;
    }
    async upsertChunks(documentId: number, chunks: UpsertLeafletChunkInput[]): Promise<void> {
        await this.ensureSchema();
        if (!chunks.length)
            return;
        const client = await this.pool.connect();
        try {
            await client.query('BEGIN');
            for (const chunk of chunks) {
                await client.query(`
            INSERT INTO leaflet_chunks (document_id, chunk_index, content, embedding, token_count, metadata)
            VALUES ($1, $2, $3, $4::vector, $5, $6)
            ON CONFLICT (document_id, chunk_index)
            DO UPDATE SET
              content = EXCLUDED.content,
              embedding = EXCLUDED.embedding,
              token_count = EXCLUDED.token_count,
              metadata = EXCLUDED.metadata;
          `, [
                    documentId,
                    chunk.chunkIndex,
                    chunk.content,
                    toVectorLiteral(chunk.embedding),
                    chunk.tokenCount ?? null,
                    chunk.metadata ?? null,
                ]);
            }
            await client.query('COMMIT');
        }
        catch (error) {
            await client.query('ROLLBACK');
            throw error;
        }
        finally {
            client.release();
        }
    }
    async similaritySearchByEmbedding(embedding: number[], topK: number): Promise<LeafletChunkMatch[]> {
        await this.ensureSchema();
        const k = Math.max(1, Math.min(topK, 20));
        const result = await this.pool.query<{
            chunk_id: string;
            document_id: string;
            title: string | null;
            drug_name: string | null;
            content: string;
            distance: number;
            metadata: Record<string, unknown> | null;
        }>(`
        SELECT
          c.id AS chunk_id,
          c.document_id,
          d.title,
          d.drug_name,
          c.content,
          (c.embedding <=> $1::vector) AS distance,
          c.metadata
        FROM leaflet_chunks c
        JOIN leaflet_documents d ON d.id = c.document_id
        ORDER BY c.embedding <=> $1::vector
        LIMIT $2;
      `, [toVectorLiteral(embedding), k]);
        return result.rows.map((row) => {
            const distance = Number(row.distance);
            const score = Math.max(0, 1 - distance);
            return {
                chunkId: Number(row.chunk_id),
                documentId: Number(row.document_id),
                title: row.title || undefined,
                drugName: row.drug_name || undefined,
                content: row.content,
                distance,
                score,
                metadata: row.metadata || undefined,
            };
        });
    }
}
function toVectorLiteral(vec: number[]): string {
    const values = vec.map((v) => (Number.isFinite(v) ? v : 0));
    return `[${values.join(',')}]`;
}
