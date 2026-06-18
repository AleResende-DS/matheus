export class ProcessRelevantFileResponseDto {
    id: string;
    name: string;
    size: number;
    url?: string | null;
    extractedText: string;
    relevantInfo: string;
    status: 'completed' | 'error';
    uploadedAt: string;
}
export class ProcessRelevantFileBatchItemDto {
    id: string;
    name: string;
    size: number;
    url?: string | null;
    extractedText: string;
    relevantInfo: string;
    status: 'completed' | 'error';
    uploadedAt: string;
    errorMessage?: string;
}
