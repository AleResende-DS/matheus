export type MicrophoneOptions = {
    deviceId?: string;
};
export class MediaDevicesClient {
    async getMicrophoneStream(options: MicrophoneOptions = {}): Promise<MediaStream> {
        const audioConstraints: MediaTrackConstraints = {
            ...(options.deviceId ? { deviceId: { exact: options.deviceId } } : {}),
            channelCount: 1,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
        };
        return navigator.mediaDevices.getUserMedia({
            audio: audioConstraints,
        });
    }
    async getScreenStream(): Promise<MediaStream> {
        if (!navigator.mediaDevices?.getDisplayMedia) {
            throw new Error("Compartilhamento de tela nao suportado neste navegador");
        }
        return navigator.mediaDevices.getDisplayMedia({
            video: true,
            audio: true,
        });
    }
    stopStream(stream?: MediaStream | null) {
        stream?.getTracks().forEach((track) => track.stop());
    }
}
