"use client";
import { useState, useRef, useCallback, useEffect } from "react";
import type { AudioCaptureSession } from "@/lib/teleconsultation-audio/domain/audio-capture-session";
import { StartAudioCaptureSessionUseCase } from "@/lib/teleconsultation-audio/application/use-cases/start-audio-capture-session.use-case";
import { StopAudioCaptureSessionUseCase } from "@/lib/teleconsultation-audio/application/use-cases/stop-audio-capture-session.use-case";
import { ReplaceScreenShareUseCase } from "@/lib/teleconsultation-audio/application/use-cases/replace-screen-share.use-case";
import { createAudioRecorder } from "@/lib/teleconsultation-audio/infrastructure/media-recorder.factory";
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333";
interface UseTranscriptionOptions {
    consultationId: string;
    deviceId?: string;
    onTranscript?: (text: string, isFinal: boolean, speakerChanged?: boolean, speaker?: number, speakerLabel?: string) => void;
    onError?: (error: string) => void;
    onTranscriptionComplete?: (fullText: string) => void;
    onTranscriptionSaved?: (audioSeconds: number, isIntermediate: boolean) => void;
    onTitleGenerated?: (title: string) => void;
}
interface UseTranscriptionReturn {
    isConnected: boolean;
    isRecording: boolean;
    isPaused: boolean;
    isProcessing: boolean;
    recordingTime: number;
    audioLevel: number;
    startRecording: (options?: {
        includeScreenShare?: boolean;
    }) => Promise<void>;
    pauseRecording: () => void;
    resumeRecording: () => void;
    stopRecording: () => void;
    requestIntermediateTranscription: () => Promise<void>;
    requestScreenShare: () => Promise<void>;
    error: string | null;
}
export function useTranscription({ consultationId, deviceId, onTranscript, onError, onTranscriptionComplete, onTranscriptionSaved, onTitleGenerated, }: UseTranscriptionOptions): UseTranscriptionReturn {
    const [isConnected, setIsConnected] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [isPaused, setIsPaused] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [recordingTime, setRecordingTime] = useState(0);
    const recordingTimeRef = useRef(0);
    const [audioLevel, setAudioLevel] = useState(0);
    const [error, setError] = useState<string | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const captureSessionRef = useRef<AudioCaptureSession | null>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);
    const analyserRef = useRef<AnalyserNode | null>(null);
    const timerRef = useRef<NodeJS.Timeout | null>(null);
    const levelIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const transcribedSecondsRef = useRef<number>(0);
    const startCaptureSessionUseCaseRef = useRef(new StartAudioCaptureSessionUseCase());
    const stopCaptureSessionUseCaseRef = useRef(new StopAudioCaptureSessionUseCase());
    const replaceScreenShareUseCaseRef = useRef(new ReplaceScreenShareUseCase());
    useEffect(() => {
        return () => {
            cleanup();
        };
    }, []);
    const cleanup = useCallback(() => {
        if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
        }
        if (levelIntervalRef.current) {
            clearInterval(levelIntervalRef.current);
            levelIntervalRef.current = null;
        }
        if (analyserRef.current) {
            analyserRef.current.disconnect();
            analyserRef.current = null;
        }
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
            mediaRecorderRef.current.stop();
        }
        mediaRecorderRef.current = null;
        if (captureSessionRef.current) {
            void stopCaptureSessionUseCaseRef.current.execute(captureSessionRef.current);
            captureSessionRef.current = null;
        }
        streamRef.current = null;
        audioChunksRef.current = [];
    }, []);
    useEffect(() => {
        if (isRecording && !isPaused) {
            timerRef.current = setInterval(() => {
                setRecordingTime((prev) => {
                    const next = prev + 1;
                    recordingTimeRef.current = next;
                    return next;
                });
            }, 1000);
        }
        else {
            if (timerRef.current) {
                clearInterval(timerRef.current);
            }
        }
        return () => {
            if (timerRef.current) {
                clearInterval(timerRef.current);
            }
        };
    }, [isRecording, isPaused]);
    const uploadAndTranscribe = useCallback(async (audioBlob: Blob, audioSeconds?: number, isIntermediate: boolean = false) => {
        setIsProcessing(true);
        setError(null);
        try {
            const audioSecondsInt = typeof audioSeconds === "number" && Number.isFinite(audioSeconds) && audioSeconds > 0
                ? Math.max(1, Math.round(audioSeconds))
                : 0;
            setIsConnected(true);
            const formData = new FormData();
            formData.append("audio", audioBlob, "audio.webm");
            const uploadResponse = await fetch(`${API_URL}/api/ai/upload-audio`, {
                method: "POST",
                credentials: "include",
                body: formData,
            });
            if (!uploadResponse.ok) {
                const errorData = await uploadResponse.json().catch(() => ({}));
                const errorMsg = errorData.data?.message || errorData.message || "Falha no upload do áudio";
                throw new Error(errorMsg);
            }
            const uploadData = await uploadResponse.json();
            const { uploadId, fileUri, fileName } = uploadData.data || uploadData;
            const response = await fetch(`${API_URL}/api/ai/transcribe-with-file`, {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    uploadId,
                    fileUri,
                    fileName,
                    consultationId,
                    audioSeconds: audioSecondsInt || undefined,
                }),
            });
            if (!response.ok) {
                throw new Error("Falha ao processar transcrição");
            }
            const reader = response.body?.getReader();
            const decoder = new TextDecoder();
            let fullText = "";
            let speechWasDetected = true;
            if (reader) {
                while (true) {
                    const { done, value } = await reader.read();
                    if (done)
                        break;
                    const chunk = decoder.decode(value);
                    const lines = chunk.split("\n");
                    for (const line of lines) {
                        if (line.startsWith("data: ")) {
                            try {
                                const data = JSON.parse(line.slice(6));
                                if ('speechDetected' in data) {
                                    speechWasDetected = Boolean(data.speechDetected);
                                }
                                if (data.type === "chunk" && data.text) {
                                    fullText += data.text;
                                    onTranscript?.(fullText, false);
                                }
                                else if (data.type === "complete") {
                                    fullText = data.fullText || fullText;
                                    onTranscript?.(fullText, true);
                                }
                                else if (data.type === "saved") {
                                    fullText = data.fullText || fullText;
                                    if (!speechWasDetected || !fullText.trim()) {
                                        onError?.("Nenhuma fala detectada no áudio");
                                        onTranscriptionComplete?.("");
                                    }
                                    else {
                                        onTranscript?.(fullText, true);
                                        if (audioSecondsInt)
                                            onTranscriptionSaved?.(audioSecondsInt, isIntermediate);
                                        onTranscriptionComplete?.(fullText);
                                    }
                                }
                                else if (data.type === "done") {
                                    fullText = data.fullText || fullText;
                                    if (!speechWasDetected || !fullText.trim()) {
                                        onError?.("Nenhuma fala detectada no áudio");
                                    }
                                    onTranscript?.(fullText, true);
                                    onTranscriptionComplete?.(fullText);
                                }
                                else if (data.type === "warning") {
                                    fullText = data.fullText || fullText;
                                    onTranscript?.(fullText, true);
                                    onTranscriptionComplete?.(fullText);
                                }
                                else if (data.type === "title" && data.title) {
                                    onTitleGenerated?.(data.title);
                                }
                                else if (data.type === "error") {
                                    throw new Error(data.error);
                                }
                            }
                            catch {
                            }
                        }
                    }
                }
            }
        }
        catch (err) {
            const errorMsg = err instanceof Error ? err.message : "Erro ao transcrever áudio";
            setError(errorMsg);
            onError?.(errorMsg);
        }
        finally {
            setIsProcessing(false);
            setIsConnected(false);
        }
    }, [consultationId, onTranscript, onError, onTranscriptionComplete, onTranscriptionSaved, onTitleGenerated]);
    const configureRecorder = useCallback((recorder: MediaRecorder, mimeTypeFallback?: string) => {
        const mimeType = recorder.mimeType || mimeTypeFallback || "audio/webm";
        recorder.ondataavailable = (event) => {
            if (event.data.size > 0) {
                audioChunksRef.current.push(event.data);
            }
        };
        recorder.onstop = async () => {
            const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
            if (audioBlob.size > 0) {
                const currentSeconds = recordingTimeRef.current;
                const deltaSeconds = currentSeconds - transcribedSecondsRef.current;
                await uploadAndTranscribe(audioBlob, deltaSeconds, false);
            }
        };
        return mimeType;
    }, [uploadAndTranscribe]);
    const stopRecording = useCallback(() => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
            mediaRecorderRef.current.stop();
        }
        mediaRecorderRef.current = null;
        if (levelIntervalRef.current) {
            clearInterval(levelIntervalRef.current);
            levelIntervalRef.current = null;
        }
        if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
        }
        if (analyserRef.current) {
            analyserRef.current.disconnect();
            analyserRef.current = null;
        }
        if (captureSessionRef.current) {
            void stopCaptureSessionUseCaseRef.current.execute(captureSessionRef.current);
            captureSessionRef.current = null;
        }
        streamRef.current = null;
        setIsRecording(false);
        setIsPaused(false);
        setAudioLevel(0);
    }, []);
    const startRecording = useCallback(async (options?: {
        includeScreenShare?: boolean;
    }) => {
        setError(null);
        audioChunksRef.current = [];
        transcribedSecondsRef.current = 0;
        try {
            const includeScreenShare = options?.includeScreenShare ?? false;
            const session = await startCaptureSessionUseCaseRef.current.execute({
                deviceId: deviceId && deviceId !== "default" ? deviceId : undefined,
                includeScreenShare,
            });
            captureSessionRef.current = session;
            streamRef.current = session.mixedStream;
            analyserRef.current = session.analyser;
            const dataArray = new Uint8Array(session.analyser.frequencyBinCount);
            levelIntervalRef.current = setInterval(() => {
                if (analyserRef.current && !isPaused) {
                    analyserRef.current.getByteFrequencyData(dataArray);
                    const average = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
                    setAudioLevel(Math.min(100, Math.round(average * 1.5)));
                }
            }, 100);
            const mediaRecorder = createAudioRecorder(session.mixedStream);
            mediaRecorderRef.current = mediaRecorder;
            configureRecorder(mediaRecorder);
            mediaRecorder.start(1000);
            setIsRecording(true);
            setIsPaused(false);
            setRecordingTime(0);
            recordingTimeRef.current = 0;
            setIsConnected(true);
        }
        catch (err) {
            const errorMsg = err instanceof Error
                ? err.message
                : "Não foi possível iniciar a gravação";
            setError(errorMsg);
            onError?.(errorMsg);
            cleanup();
        }
    }, [onError, cleanup, deviceId, isPaused, configureRecorder]);
    const pauseRecording = useCallback(() => {
        if (mediaRecorderRef.current && isRecording && !isPaused) {
            mediaRecorderRef.current.pause();
            setIsPaused(true);
        }
    }, [isRecording, isPaused]);
    const resumeRecording = useCallback(() => {
        if (mediaRecorderRef.current && isRecording && isPaused) {
            mediaRecorderRef.current.resume();
            setIsPaused(false);
        }
    }, [isRecording, isPaused]);
    const requestIntermediateTranscription = useCallback(async () => {
        if (!isRecording || audioChunksRef.current.length === 0) {
            console.warn("Cannot request intermediate transcription: not recording or no audio chunks");
            return;
        }
        if (isProcessing) {
            console.warn("Cannot request intermediate transcription: already processing");
            return;
        }
        try {
            const mimeType = mediaRecorderRef.current?.mimeType || "audio/webm";
            const stream = streamRef.current;
            const oldMediaRecorder = mediaRecorderRef.current;
            if (!oldMediaRecorder || !stream) {
                throw new Error("MediaRecorder or stream not available");
            }
            const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
            const currentSeconds = recordingTimeRef.current;
            const deltaSeconds = currentSeconds - transcribedSecondsRef.current;
            oldMediaRecorder.onstop = null;
            oldMediaRecorder.stop();
            await new Promise(resolve => setTimeout(resolve, 100));
            await uploadAndTranscribe(audioBlob, deltaSeconds, true);
            transcribedSecondsRef.current = currentSeconds;
            const newMediaRecorder = createAudioRecorder(stream, mimeType);
            configureRecorder(newMediaRecorder, mimeType);
            mediaRecorderRef.current = newMediaRecorder;
            audioChunksRef.current = [];
            newMediaRecorder.start(1000);
        }
        catch (err) {
            const errorMsg = err instanceof Error ? err.message : "Erro ao processar transcrição intermediária";
            setError(errorMsg);
            onError?.(errorMsg);
            console.error("Error in requestIntermediateTranscription:", err);
        }
    }, [isRecording, isProcessing, uploadAndTranscribe, onError, configureRecorder]);
    const requestScreenShare = useCallback(async () => {
        if (!isRecording) {
            console.warn("Cannot request screen share: not recording");
            return;
        }
        if (isProcessing) {
            console.warn("Cannot request screen share: already processing");
            return;
        }
        if (!captureSessionRef.current) {
            const message = "Sessao de gravacao nao encontrada";
            setError(message);
            onError?.(message);
            return;
        }
        try {
            const currentRecorder = mediaRecorderRef.current;
            const currentStream = streamRef.current;
            const mimeType = currentRecorder?.mimeType || "audio/webm";
            if (currentRecorder && currentStream) {
                const currentSeconds = recordingTimeRef.current;
                const deltaSeconds = currentSeconds - transcribedSecondsRef.current;
                const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
                currentRecorder.onstop = null;
                currentRecorder.stop();
                await new Promise((resolve) => setTimeout(resolve, 100));
                if (audioBlob.size > 0) {
                    await uploadAndTranscribe(audioBlob, deltaSeconds, true);
                    transcribedSecondsRef.current = currentSeconds;
                }
            }
            audioChunksRef.current = [];
            const updatedSession = await replaceScreenShareUseCaseRef.current.execute(captureSessionRef.current);
            captureSessionRef.current = updatedSession;
            streamRef.current = updatedSession.mixedStream;
            analyserRef.current = updatedSession.analyser;
            if (levelIntervalRef.current) {
                clearInterval(levelIntervalRef.current);
            }
            const dataArray = new Uint8Array(updatedSession.analyser.frequencyBinCount);
            levelIntervalRef.current = setInterval(() => {
                if (analyserRef.current && !isPaused) {
                    analyserRef.current.getByteFrequencyData(dataArray);
                    const average = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
                    setAudioLevel(Math.min(100, Math.round(average * 1.5)));
                }
            }, 100);
            const nextRecorder = createAudioRecorder(updatedSession.mixedStream);
            mediaRecorderRef.current = nextRecorder;
            configureRecorder(nextRecorder);
            const handleScreenShareEnded = () => {
                if (!mediaRecorderRef.current || mediaRecorderRef.current.state === "inactive")
                    return;
                const message = "Compartilhamento de tela encerrado. A gravacao foi finalizada.";
                setError(message);
                onError?.(message);
                stopRecording();
            };
            if (updatedSession.screenStream) {
                updatedSession.screenStream.getTracks().forEach((track) => {
                    track.addEventListener("ended", handleScreenShareEnded);
                });
            }
            nextRecorder.start(1000);
        }
        catch (err) {
            const errorMsg = err instanceof Error
                ? err.message
                : "Nao foi possivel iniciar o compartilhamento de tela";
            setError(errorMsg);
            onError?.(errorMsg);
        }
    }, [isRecording, isPaused, isProcessing, configureRecorder, onError, uploadAndTranscribe, stopRecording]);
    return {
        isConnected,
        isRecording,
        isPaused,
        isProcessing,
        recordingTime,
        audioLevel,
        startRecording,
        pauseRecording,
        resumeRecording,
        stopRecording,
        requestIntermediateTranscription,
        requestScreenShare,
        error,
    };
}
