import { Inject, Injectable } from '@nestjs/common';
import type { ChatModelPort } from '../ports/chat-model.port';
import type { AiModelsPort } from '../ports/ai-models.port';
import { CHAT_MODEL, AI_MODELS } from '../tokens';
import { patientDataUpdateV1 } from '../prompt-core';
import type { PatientDataUpdateInput, PatientDataUpdateOutput, } from '../prompt-core/prompts/patient-data-update.v1';
export interface UpdatePatientDataInput {
    transcription: string;
    prescriptions: PatientDataUpdateInput['prescriptions'];
    currentMedicalData: PatientDataUpdateInput['currentMedicalData'];
}
export interface UpdatePatientDataResult {
    operations: PatientDataUpdateOutput['operations'];
    meta: {
        prompt: {
            id: string;
            version: number;
        };
        provider: string;
        model: string;
        usage?: {
            promptTokens?: number;
            outputTokens?: number;
            totalTokens?: number;
            raw?: unknown;
        };
    };
}
@Injectable()
export class UpdatePatientDataUseCase {
    constructor(
    @Inject(CHAT_MODEL)
    private readonly chat: ChatModelPort, 
    @Inject(AI_MODELS)
    private readonly models: AiModelsPort) { }
    async execute(input: UpdatePatientDataInput): Promise<UpdatePatientDataResult> {
        const prompt = patientDataUpdateV1.build({
            transcription: input.transcription,
            prescriptions: input.prescriptions,
            currentMedicalData: input.currentMedicalData,
        });
        const result = await this.chat.generateJson<unknown>({
            system: prompt.system,
            user: prompt.user,
            model: this.models.getModel('PATIENT_DATA_UPDATE'),
            temperature: prompt.temperature,
            maxTokens: prompt.maxTokens,
            responseMimeType: prompt.responseMimeType,
            timeoutMs: this.models.getTimeoutMs(),
            thinkingBudget: prompt.thinkingBudget,
        });
        const parsed = patientDataUpdateV1.parse(result.raw);
        return {
            operations: parsed.operations,
            meta: {
                prompt: { id: prompt.ref.id, version: prompt.ref.version },
                provider: result.meta.provider,
                model: result.meta.model,
                usage: result.meta.usage
                    ? {
                        promptTokens: result.meta.usage.promptTokens,
                        outputTokens: result.meta.usage.outputTokens,
                        totalTokens: result.meta.usage.totalTokens,
                        raw: result.meta.usage.raw,
                    }
                    : undefined,
            },
        };
    }
}
