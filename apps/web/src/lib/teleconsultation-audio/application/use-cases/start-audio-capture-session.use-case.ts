import type { AudioCaptureSession } from "../../domain/audio-capture-session";
import { AudioMixerService } from "../../infrastructure/audio-mixer.service";
import { MediaDevicesClient } from "../../infrastructure/media-devices.client";
export type StartAudioCaptureSessionInput = {
    deviceId?: string;
    includeScreenShare?: boolean;
};
export class StartAudioCaptureSessionUseCase {
    constructor(private readonly mediaDevices = new MediaDevicesClient(), private readonly audioMixer = new AudioMixerService()) { }
    async execute(input: StartAudioCaptureSessionInput): Promise<AudioCaptureSession> {
        const microphoneStream = await this.mediaDevices.getMicrophoneStream({
            deviceId: input.deviceId,
        });
        let screenStream: MediaStream | null = null;
        if (input.includeScreenShare) {
            screenStream = await this.mediaDevices.getScreenStream();
            if (screenStream.getAudioTracks().length === 0) {
                this.mediaDevices.stopStream(screenStream);
                this.mediaDevices.stopStream(microphoneStream);
                throw new Error("Selecione uma guia e ative o audio da guia para continuar");
            }
        }
        const streams = screenStream ? [screenStream, microphoneStream] : [microphoneStream];
        const { audioContext, mixedStream, analyser } = this.audioMixer.createMixedStream(streams);
        try {
            await audioContext.resume();
        }
        catch {
        }
        return {
            microphoneStream,
            screenStream,
            mixedStream,
            audioContext,
            analyser,
        };
    }
}
