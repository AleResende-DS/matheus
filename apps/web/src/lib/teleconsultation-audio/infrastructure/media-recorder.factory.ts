export function resolveAudioMimeType(): string | null {
    if (MediaRecorder.isTypeSupported("audio/webm;codecs=opus")) {
        return "audio/webm;codecs=opus";
    }
    if (MediaRecorder.isTypeSupported("audio/webm")) {
        return "audio/webm";
    }
    if (MediaRecorder.isTypeSupported("audio/mp4")) {
        return "audio/mp4";
    }
    return null;
}
export function createAudioRecorder(stream: MediaStream, mimeType?: string): MediaRecorder {
    if (mimeType) {
        return new MediaRecorder(stream, { mimeType });
    }
    const resolved = resolveAudioMimeType();
    return resolved ? new MediaRecorder(stream, { mimeType: resolved }) : new MediaRecorder(stream);
}
