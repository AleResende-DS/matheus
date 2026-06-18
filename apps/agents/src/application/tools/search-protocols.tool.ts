import { tool } from 'ai';
import { z } from 'zod';
export function createSearchProtocolsTool(apiKey: string) {
    return tool({
        description: '[removed]',
        inputSchema: z.object({
            condition: z.string().describe('Condição clínica, procedimento ou tema do protocolo'),
        }),
        execute: async ({ condition }) => {
            if (!apiKey) {
                return { error: 'Web search não configurado. Configure SERPER_API_KEY.' };
            }
            const query = `${condition} protocolo clínico guideline site:nice.org.uk OR site:uptodate.com OR site:saude.gov.br OR site:scielo.br OR site:pubmed.ncbi.nlm.nih.gov`;
            const response = await fetch('https://google.serper.dev/search', {
                method: 'POST',
                headers: {
                    'X-API-KEY': apiKey,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    q: query,
                    gl: 'br',
                    hl: 'pt-br',
                    num: 5,
                }),
            });
            if (!response.ok) {
                return { error: `Erro na busca: ${response.status}` };
            }
            const data = await response.json();
            const results = (data.organic || []).slice(0, 5).map((r: any) => ({
                title: r.title,
                snippet: r.snippet,
                link: r.link,
                source: extractSource(r.link),
            }));
            return { results };
        },
    });
}
function extractSource(url: string): string {
    try {
        const hostname = new URL(url).hostname.replace('www.', '');
        const sources: Record<string, string> = {
            'nice.org.uk': 'NICE Guidelines',
            'uptodate.com': 'UpToDate',
            'saude.gov.br': 'Ministério da Saúde',
            'scielo.br': 'SciELO',
            'pubmed.ncbi.nlm.nih.gov': 'PubMed',
        };
        return sources[hostname] || hostname;
    }
    catch {
        return 'Web';
    }
}
