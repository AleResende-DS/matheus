export type ConsultationInput = {
    transcription: string;
    relevantInfo?: string;
};
export function buildConsultationInput(input: ConsultationInput): string {
    const parts: string[] = [];
    parts.push('<transcricao-da-consulta>');
    parts.push(input.transcription.trim());
    parts.push('</transcricao-da-consulta>');
    if (input.relevantInfo?.trim()) {
        parts.push('');
        parts.push('<informacoes-relevantes>');
        parts.push(input.relevantInfo.trim());
        parts.push('</informacoes-relevantes>');
    }
    return parts.join('\n');
}
