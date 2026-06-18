import { Module } from '@nestjs/common';
import { AI_MODELS, CHAT_MODEL, TRANSCRIPTION_MODEL, DOCUMENT_VISION } from '../../application/tokens';
import { OpenAiChatModel } from './openai-chat.model';
import { GeminiChatModel } from './gemini-chat.model';
import { MultiChatModel } from './multi-chat.model';
import { GeminiTranscriptionModel } from './gemini-transcription.model';
import { GeminiDocumentVisionProvider } from './gemini-document-vision.provider';
import { AiModelsConfig } from './ai-models.config';
@Module({
    providers: [
        OpenAiChatModel,
        GeminiChatModel,
        MultiChatModel,
        GeminiTranscriptionModel,
        GeminiDocumentVisionProvider,
        AiModelsConfig,
        {
            provide: CHAT_MODEL,
            useExisting: MultiChatModel,
        },
        {
            provide: TRANSCRIPTION_MODEL,
            useExisting: GeminiTranscriptionModel,
        },
        {
            provide: DOCUMENT_VISION,
            useExisting: GeminiDocumentVisionProvider,
        },
        {
            provide: AI_MODELS,
            useExisting: AiModelsConfig,
        },
    ],
    exports: [CHAT_MODEL, TRANSCRIPTION_MODEL, DOCUMENT_VISION, AI_MODELS],
})
export class LlmModule {
}
