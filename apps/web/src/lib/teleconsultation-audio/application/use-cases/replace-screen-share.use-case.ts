import type { AudioCaptureSession } from "../../domain/audio-capture-session";
import { AudioMixerService } from "../../infrastructure/audio-mixer.service";
import { MediaDevicesClient } from "../../infrastructure/media-devices.client";
export class ReplaceScreenShareUseCase {
    constructor(private readonly mediaDevices = new MediaDevicesClient(), private readonly audioMixer = new AudioMixerService()) { }
    async execute(session: AudioCaptureSession): Promise<AudioCaptureSession> {
        const screenStream = await this.mediaDevices.getScreenStream();
        if (screenStream.getAudioTracks().length === 0) {
            this.mediaDevices.stopStream(screenStream);
            throw new Error("Selecione uma guia e ative o audio da guia para continuar");
        }
        const { audioContext, mixedStream, analyser } = this.audioMixer.createMixedStream([
            screenStream,
            session.microphoneStream,
        ]);
        try {
            await audioContext.resume();
        }
        catch {
        }
        this.mediaDevices.stopStream(session.mixedStream);
        if (session.screenStream) {
            this.mediaDevices.stopStream(session.screenStream);
        }
        session.analyser.disconnect();
        await this.audioMixer.close(session.audioContext);
        return {
            microphoneStream: session.microphoneStream,
            screenStream,
            mixedStream,
            audioContext,
            analyser,
        };
    }
}
