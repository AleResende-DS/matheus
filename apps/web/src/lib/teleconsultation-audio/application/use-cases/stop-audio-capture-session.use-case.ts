import type { AudioCaptureSession } from "../../domain/audio-capture-session";
import { AudioMixerService } from "../../infrastructure/audio-mixer.service";
import { MediaDevicesClient } from "../../infrastructure/media-devices.client";
export class StopAudioCaptureSessionUseCase {
    constructor(private readonly mediaDevices = new MediaDevicesClient(), private readonly audioMixer = new AudioMixerService()) { }
    async execute(session?: AudioCaptureSession | null) {
        if (!session)
            return;
        this.mediaDevices.stopStream(session.mixedStream);
        this.mediaDevices.stopStream(session.microphoneStream);
        if (session.screenStream) {
            this.mediaDevices.stopStream(session.screenStream);
        }
        session.analyser.disconnect();
        await this.audioMixer.close(session.audioContext);
    }
}
