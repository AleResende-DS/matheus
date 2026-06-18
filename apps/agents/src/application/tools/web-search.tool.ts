import { tool } from 'ai';
import { z } from 'zod';
import { GoogleGenAI } from '@google/genai';
export function createWebSearchTool(googleApiKey: string, model?: string) {
    return tool({
        description: '[removed]',
        inputSchema: z.object({
            query: z.string().describe('Pergunta ou termo de busca em português ou inglês'),
        }),
        execute: async ({ query }) => {
            if (!googleApiKey) {
                return { error: 'GOOGLE_API_KEY não configurada.' };
            }
            const client = new GoogleGenAI({ apiKey: googleApiKey });
            const response = await client.models.generateContent({
                model: model || 'gemini-2.5-flash-lite',
                contents: query,
                config: {
                    tools: [{ googleSearch: {} }],
                    temperature: 0.2,
                    maxOutputTokens: 2048,
                },
            });
            const text = response.text || '';
            const groundingMetadata = response.candidates?.[0]?.groundingMetadata;
            const sources = groundingMetadata?.groundingChunks
                ?.map((chunk: any) => ({
                title: chunk.web?.title,
                url: chunk.web?.uri,
            }))
                .filter((s: any) => s.url) ?? [];
            return { answer: text, sources };
        },
    });
}
