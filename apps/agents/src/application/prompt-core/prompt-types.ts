export type PromptId = 'patient_summary' | 'transcription_diarize' | 'markdown_document_generate' | 'markdown_document_improve' | 'consultation_context_generate' | 'template_generate' | 'template_format' | 'template_refine' | 'document_alerts_analyze' | 'consultation_title_generate' | 'consultation_patient_info_extract' | 'structured_prescription_generate' | 'structured_exam_request_generate' | 'structured_certificate_generate' | 'structured_referral_generate' | 'structured_attendance_declaration_generate' | 'patient_data_update';
export type PromptVersion = number;
export type PromptRef = {
    id: PromptId;
    version: PromptVersion;
};
export type PromptBuildResult = {
    ref: PromptRef;
    system?: string;
    user: string;
    responseMimeType?: 'application/json' | 'text/plain';
    responseSchema?: unknown;
    temperature?: number;
    maxTokens?: number;
    thinkingBudget?: number;
};
export type PromptDefinition<TInput, TOutput> = {
    ref: PromptRef;
    build(input: TInput): PromptBuildResult;
    parse(raw: unknown): TOutput;
};
