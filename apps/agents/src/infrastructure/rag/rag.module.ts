import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool } from 'pg';
import { EMBEDDING_PROVIDER, VECTOR_STORE } from '../../application/tokens';
import { IngestLeafletUseCase } from '../../application/use-cases/ingest-leaflet.usecase';
import { RetrieveLeafletChunksUseCase } from '../../application/use-cases/retrieve-leaflet-chunks.usecase';
import { OpenAiEmbeddingProvider } from '../embedding/openai-embedding.provider';
import { PGVECTOR_POOL } from '../pgvector/pgvector.tokens';
import { PgVectorSchemaService } from '../pgvector/pgvector.schema.service';
import { PgVectorStore } from '../pgvector/pgvector.store';
@Module({
    providers: [
        {
            provide: PGVECTOR_POOL,
            inject: [ConfigService],
            useFactory: (config: ConfigService) => {
                const url = config.get<string>('VECTOR_DATABASE_URL');
                return new Pool({
                    connectionString: url,
                    max: 5,
                });
            },
        },
        PgVectorSchemaService,
        PgVectorStore,
        OpenAiEmbeddingProvider,
        IngestLeafletUseCase,
        RetrieveLeafletChunksUseCase,
        {
            provide: VECTOR_STORE,
            useExisting: PgVectorStore,
        },
        {
            provide: EMBEDDING_PROVIDER,
            useExisting: OpenAiEmbeddingProvider,
        },
    ],
    exports: [IngestLeafletUseCase, RetrieveLeafletChunksUseCase, PgVectorSchemaService],
})
export class RagModule {
}
