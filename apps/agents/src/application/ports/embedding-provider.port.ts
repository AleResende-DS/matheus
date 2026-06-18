export interface EmbeddingProviderPort {
    embedQuery(text: string): Promise<number[]>;
    embedTexts(texts: string[]): Promise<number[][]>;
    readonly dimensions: number;
}
