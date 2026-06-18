import { tool } from 'ai';
import { z } from 'zod';
import { RetrieveLeafletChunksUseCase } from '../use-cases/retrieve-leaflet-chunks.usecase';
export function createSearchMedicationsTool(retrieveLeaflets: RetrieveLeafletChunksUseCase) {
    return tool({
        description: '[removed]',
        inputSchema: z.object({
            query: z.string().describe('Nome do medicamento, princípio ativo ou pergunta sobre o medicamento'),
            topK: z.number().optional().default(6).describe('Número de trechos relevantes a retornar'),
        }),
        execute: async ({ query, topK }) => {
            const results = await retrieveLeaflets.execute({ query, topK });
            if (results.length === 0) {
                return { found: false, message: 'Nenhuma informação encontrada na base de bulas.' };
            }
            return {
                found: true,
                results: results.map((r) => ({
                    source: r.title,
                    content: r.snippet,
                    drugName: r.metadata?.drugName,
                    relevance: r.score,
                })),
            };
        },
    });
}
