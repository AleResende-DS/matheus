import { tool } from 'ai';
import { z } from 'zod';
interface GenerateDocumentDeps {
    apiBaseUrl: string;
}
export function createGenerateDocumentTool(deps: GenerateDocumentDeps) {
    return tool({
        description: '[removed]',
        inputSchema: z.object({
            consultationId: z.string().describe('ID da consulta'),
            templateKey: z.enum([
                'PRESCRICAO',
                'ATESTADO',
                'PEDIDO_EXAMES',
                'LAUDO',
                'ENCAMINHAMENTO',
                'DECLARACAO_COMPARECIMENTO',
                'ANAMNESE',
            ]).describe('Tipo de documento a gerar'),
            instructions: z.string().describe('Instruções específicas do médico para a geração (ex: "receita de amoxicilina 500mg 8/8h por 7 dias")'),
        }),
        execute: async ({ consultationId, templateKey, instructions }) => {
            try {
                const response = await fetch(`${deps.apiBaseUrl}/api/documents/consultation/${consultationId}/generate`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ templateKey, instructions }),
                });
                if (!response.ok) {
                    return { success: false, error: `Erro ao gerar documento: ${response.status}` };
                }
                const doc = await response.json();
                return {
                    success: true,
                    documentId: doc.id,
                    type: doc.type,
                    message: `Documento ${templateKey} gerado com sucesso. O médico pode revisá-lo na aba de documentos.`,
                };
            }
            catch (err: any) {
                return { success: false, error: `Falha ao gerar documento: ${err.message}` };
            }
        },
    });
}
