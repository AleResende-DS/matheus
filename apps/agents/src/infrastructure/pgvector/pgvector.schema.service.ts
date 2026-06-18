import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool } from 'pg';
import { PGVECTOR_POOL } from './pgvector.tokens';
@Injectable()
export class PgVectorSchemaService {
    private readonly logger = new Logger(PgVectorSchemaService.name);
    private ensured = false;
    constructor(
    @Inject(PGVECTOR_POOL)
    private readonly pool: Pool, private readonly config: ConfigService) { }
    get dimensions(): number {
        const raw = this.config.get<string>('VECTOR_DIMENSIONS');
        const parsed = raw ? Number(raw) : NaN;
        return Number.isFinite(parsed) && parsed > 0 ? parsed : 1536;
    }
    async ensureSchema(): Promise<void> {
        if (this.ensured)
            return;
        await this.pool.query('CREATE EXTENSION IF NOT EXISTS vector;');
        const dims = this.dimensions;
        await this.pool.query(`
      CREATE TABLE IF NOT EXISTS leaflet_documents (
        id            BIGSERIAL PRIMARY KEY,
        external_id   TEXT NOT NULL UNIQUE,
        title         TEXT,
        drug_name     TEXT,
        language      TEXT,
        source        TEXT,
        metadata      JSONB,
        created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
        await this.pool.query(`
      CREATE TABLE IF NOT EXISTS leaflet_chunks (
        id          BIGSERIAL PRIMARY KEY,
        document_id BIGINT NOT NULL REFERENCES leaflet_documents(id) ON DELETE CASCADE,
        chunk_index INTEGER NOT NULL,
        content     TEXT NOT NULL,
        embedding   VECTOR(${dims}) NOT NULL,
        token_count INTEGER,
        metadata    JSONB,
        created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE(document_id, chunk_index)
      );
    `);
        await this.pool.query('CREATE INDEX IF NOT EXISTS leaflet_chunks_document_id_idx ON leaflet_chunks(document_id);');
        try {
            await this.pool.query('CREATE INDEX IF NOT EXISTS leaflet_chunks_embedding_hnsw_idx ON leaflet_chunks USING hnsw (embedding vector_cosine_ops);');
        }
        catch (error: any) {
            this.logger.warn(`Failed to create HNSW index (will try IVFFLAT). Reason: ${error?.message || error}`);
            try {
                await this.pool.query('CREATE INDEX IF NOT EXISTS leaflet_chunks_embedding_ivfflat_idx ON leaflet_chunks USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);');
            }
            catch (error2: any) {
                this.logger.warn(`Failed to create IVFFLAT index as well. Vector search will still work (no ANN index). Reason: ${error2?.message || error2}`);
            }
        }
        this.ensured = true;
        this.logger.log(`pgvector schema ensured (dims=${dims})`);
    }
}
