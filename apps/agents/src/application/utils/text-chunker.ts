export interface ChunkTextOptions {
    maxChars: number;
    overlapChars: number;
}
export function chunkText(input: string, options: ChunkTextOptions): string[] {
    const maxChars = Math.max(200, options.maxChars);
    const overlapChars = Math.max(0, Math.min(options.overlapChars, Math.floor(maxChars / 2)));
    const text = normalizeText(input);
    if (!text)
        return [];
    const chunks: string[] = [];
    let start = 0;
    while (start < text.length) {
        let end = Math.min(start + maxChars, text.length);
        if (end < text.length) {
            const slice = text.slice(start, end);
            const cutCandidates = [
                slice.lastIndexOf('\n\n'),
                slice.lastIndexOf('\n'),
                slice.lastIndexOf('. '),
                slice.lastIndexOf('; '),
            ];
            const bestCut = cutCandidates.find((idx) => idx >= Math.floor(maxChars * 0.5));
            if (typeof bestCut === 'number' && bestCut > 0) {
                end = start + bestCut + 1;
            }
        }
        const chunk = text.slice(start, end).trim();
        if (chunk) {
            if (chunks.length === 0 || chunks[chunks.length - 1] !== chunk) {
                chunks.push(chunk);
            }
        }
        if (end >= text.length)
            break;
        start = Math.max(0, end - overlapChars);
    }
    return chunks;
}
function normalizeText(input: string): string {
    return input
        .replace(/\r\n/g, '\n')
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .replace(/[ \t]{2,}/g, ' ')
        .trim();
}
