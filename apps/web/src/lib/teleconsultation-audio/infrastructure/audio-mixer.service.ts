export type MixedAudioResult = {
    audioContext: AudioContext;
    mixedStream: MediaStream;
    analyser: AnalyserNode;
};
export class AudioMixerService {
    createMixedStream(streams: MediaStream[]): MixedAudioResult {
        const audioContext = new AudioContext();
        const destination = audioContext.createMediaStreamDestination();
        const mix = audioContext.createGain();
        mix.connect(destination);
        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 256;
        mix.connect(analyser);
        streams.forEach((stream) => {
            if (stream.getAudioTracks().length === 0)
                return;
            const source = audioContext.createMediaStreamSource(stream);
            source.connect(mix);
        });
        return {
            audioContext,
            mixedStream: destination.stream,
            analyser,
        };
    }
    async close(audioContext?: AudioContext | null) {
        if (audioContext && audioContext.state !== "closed") {
            await audioContext.close();
        }
    }
}
