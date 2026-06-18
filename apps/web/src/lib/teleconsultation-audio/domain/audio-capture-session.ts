export type AudioCaptureState = "idle" | "recording" | "paused";
export interface AudioCaptureSession {
    microphoneStream: MediaStream;
    screenStream?: MediaStream | null;
    mixedStream: MediaStream;
    audioContext: AudioContext;
    analyser: AnalyserNode;
}
