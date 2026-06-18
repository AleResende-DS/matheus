"use client";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { Mic } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, } from "@/components/ui/dropdown-menu";
type AudioInputDevice = {
    deviceId: string;
    label: string;
};
export const MIC_STORAGE_KEY = "yourbrand:preferred-mic-id";
export function MicrophoneDropdownMenu(props: {
    value: string | null;
    onChange: (deviceId: string | null) => void;
    children: ReactNode;
}) {
    const { value, onChange, children } = props;
    const [open, setOpen] = useState(false);
    const [devices, setDevices] = useState<AudioInputDevice[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [hasPermission, setHasPermission] = useState<boolean | null>(null);
    const [audioDetectedByDeviceId, setAudioDetectedByDeviceId] = useState<Record<string, boolean>>({});
    const [micReadyByDeviceId, setMicReadyByDeviceId] = useState<Record<string, boolean>>({});
    const [, setMicErrorByDeviceId] = useState<Record<string, string>>({});
    const [levelByDeviceId, setLevelByDeviceId] = useState<Record<string, number>>({});
    const audioContextRef = useRef<AudioContext | null>(null);
    const gainNodeRef = useRef<GainNode | null>(null);
    const animationFrameRef = useRef<number | null>(null);
    const lastHeardAtRef = useRef<Record<string, number>>({});
    const streamsByDeviceIdRef = useRef<Record<string, MediaStream>>({});
    const sourceByDeviceIdRef = useRef<Record<string, MediaStreamAudioSourceNode>>({});
    const analyserByDeviceIdRef = useRef<Record<string, AnalyserNode>>({});
    const timeDataByDeviceIdRef = useRef<Record<string, Float32Array<ArrayBuffer> | Uint8Array<ArrayBuffer>>>({});
    const levelByDeviceIdRef = useRef<Record<string, number>>({});
    const audioDetectedByDeviceIdRef = useRef<Record<string, boolean>>({});
    const cleanupMonitoring = () => {
        if (animationFrameRef.current) {
            cancelAnimationFrame(animationFrameRef.current);
            animationFrameRef.current = null;
        }
        Object.values(analyserByDeviceIdRef.current).forEach((node) => {
            try {
                node.disconnect();
            }
            catch { }
        });
        Object.values(sourceByDeviceIdRef.current).forEach((node) => {
            try {
                node.disconnect();
            }
            catch { }
        });
        analyserByDeviceIdRef.current = {};
        sourceByDeviceIdRef.current = {};
        timeDataByDeviceIdRef.current = {};
        lastHeardAtRef.current = {};
        Object.values(streamsByDeviceIdRef.current).forEach((stream) => {
            stream.getTracks().forEach((t) => t.stop());
        });
        streamsByDeviceIdRef.current = {};
        if (gainNodeRef.current) {
            try {
                gainNodeRef.current.disconnect();
            }
            catch { }
            gainNodeRef.current = null;
        }
        if (audioContextRef.current && audioContextRef.current.state !== "closed") {
            audioContextRef.current.close().catch(() => { });
            audioContextRef.current = null;
        }
        levelByDeviceIdRef.current = {};
        audioDetectedByDeviceIdRef.current = {};
        setLevelByDeviceId({});
        setAudioDetectedByDeviceId({});
        setMicReadyByDeviceId({});
        setMicErrorByDeviceId({});
    };
    const loadDevices = async () => {
        setIsLoading(true);
        try {
            if (hasPermission !== true) {
                try {
                    const tmp = await navigator.mediaDevices.getUserMedia({ audio: true });
                    tmp.getTracks().forEach((t) => t.stop());
                    setHasPermission(true);
                }
                catch (e) {
                    console.warn("Microphone permission denied", e);
                    setHasPermission(false);
                }
            }
            const all = await navigator.mediaDevices.enumerateDevices();
            const audioInputs = all
                .filter((d) => d.kind === "audioinput" && d.deviceId)
                .map((d) => ({
                deviceId: d.deviceId,
                label: d.label || "Microfone",
            }));
            const uniqueDevices = audioInputs.filter((device, index, self) => index === self.findIndex((t) => t.deviceId === device.deviceId));
            setDevices(uniqueDevices);
        }
        catch (error) {
            console.error(error);
            toast.error("Não foi possível listar microfones");
            setDevices([]);
        }
        finally {
            setIsLoading(false);
        }
    };
    const getOrCreateAudioContext = () => {
        if (audioContextRef.current)
            return audioContextRef.current;
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        const audioContext = new AudioContextClass();
        audioContextRef.current = audioContext;
        const gain = audioContext.createGain();
        gain.gain.value = 0;
        gain.connect(audioContext.destination);
        gainNodeRef.current = gain;
        return audioContext;
    };
    const stopMonitoringDevice = (deviceId: string) => {
        try {
            analyserByDeviceIdRef.current[deviceId]?.disconnect();
        }
        catch { }
        try {
            sourceByDeviceIdRef.current[deviceId]?.disconnect();
        }
        catch { }
        delete analyserByDeviceIdRef.current[deviceId];
        delete sourceByDeviceIdRef.current[deviceId];
        delete timeDataByDeviceIdRef.current[deviceId];
        delete lastHeardAtRef.current[deviceId];
        const stream = streamsByDeviceIdRef.current[deviceId];
        if (stream) {
            stream.getTracks().forEach((t) => t.stop());
            delete streamsByDeviceIdRef.current[deviceId];
        }
        levelByDeviceIdRef.current[deviceId] = 0;
        audioDetectedByDeviceIdRef.current[deviceId] = false;
        setLevelByDeviceId((prev) => ({ ...prev, [deviceId]: 0 }));
        setAudioDetectedByDeviceId((prev) => ({ ...prev, [deviceId]: false }));
        setMicReadyByDeviceId((prev) => ({ ...prev, [deviceId]: false }));
    };
    const startMonitoringDevice = async (deviceId: string) => {
        if (!deviceId)
            return;
        if (streamsByDeviceIdRef.current[deviceId])
            return;
        setMicReadyByDeviceId((prev) => ({ ...prev, [deviceId]: false }));
        setMicErrorByDeviceId((prev) => {
            if (!prev[deviceId])
                return prev;
            const next = { ...prev };
            delete next[deviceId];
            return next;
        });
        try {
            const constraints: MediaStreamConstraints = {
                audio: { deviceId: deviceId === "default" ? undefined : { exact: deviceId } },
            };
            const stream = await navigator.mediaDevices.getUserMedia(constraints);
            streamsByDeviceIdRef.current[deviceId] = stream;
            const tracks = stream.getAudioTracks();
            if (!tracks.length || tracks[0].readyState !== "live") {
                throw new Error("Stream de áudio inválido");
            }
            const audioContext = getOrCreateAudioContext();
            await audioContext.resume().catch(() => { });
            const source = audioContext.createMediaStreamSource(stream);
            const analyser = audioContext.createAnalyser();
            analyser.fftSize = 2048;
            analyser.smoothingTimeConstant = 0.35;
            source.connect(analyser);
            if (gainNodeRef.current) {
                analyser.connect(gainNodeRef.current);
            }
            sourceByDeviceIdRef.current[deviceId] = source;
            analyserByDeviceIdRef.current[deviceId] = analyser;
            if (typeof (analyser as any).getFloatTimeDomainData === "function") {
                timeDataByDeviceIdRef.current[deviceId] = new Float32Array(analyser.fftSize);
            }
            else {
                timeDataByDeviceIdRef.current[deviceId] = new Uint8Array(analyser.fftSize);
            }
            setMicReadyByDeviceId((prev) => ({ ...prev, [deviceId]: true }));
        }
        catch (error) {
            console.error("Erro ao inicializar microfone:", { deviceId, error });
            stopMonitoringDevice(deviceId);
            setMicErrorByDeviceId((prev) => ({
                ...prev,
                [deviceId]: error instanceof Error ? error.message : "Falha ao inicializar microfone",
            }));
        }
    };
    const startMetersLoop = () => {
        if (animationFrameRef.current)
            return;
        const UPDATE_INTERVAL_MS = 33;
        const HOLD_AUDIO_MS = 10000;
        const MIN_DB = -65;
        const MAX_DB = -10;
        const DETECT_THRESHOLD_LEVEL = 25;
        const SMOOTHING_ALPHA_UP = 0.42;
        const SMOOTHING_ALPHA_DOWN = 0.32;
        let lastUpdateAt = 0;
        const tick = (now: number) => {
            if (now - lastUpdateAt >= UPDATE_INTERVAL_MS) {
                lastUpdateAt = now;
                const analyserMap = analyserByDeviceIdRef.current;
                const dataMap = timeDataByDeviceIdRef.current;
                let levelsChanged = false;
                let audioChanged = false;
                const nextLevels: Record<string, number> = { ...levelByDeviceIdRef.current };
                const nextAudio: Record<string, boolean> = { ...audioDetectedByDeviceIdRef.current };
                for (const deviceId of Object.keys(analyserMap)) {
                    const analyser = analyserMap[deviceId];
                    const data = dataMap[deviceId];
                    if (!analyser || !data)
                        continue;
                    let rms = 0;
                    if (data instanceof Float32Array && typeof (analyser as any).getFloatTimeDomainData === "function") {
                        (analyser as any).getFloatTimeDomainData(data);
                        let sumSquares = 0;
                        for (let i = 0; i < data.length; i++) {
                            const v = data[i];
                            sumSquares += v * v;
                        }
                        rms = Math.sqrt(sumSquares / data.length);
                    }
                    else if (data instanceof Uint8Array) {
                        analyser.getByteTimeDomainData(data);
                        let sumSquares = 0;
                        for (let i = 0; i < data.length; i++) {
                            const v = (data[i] - 128) / 128;
                            sumSquares += v * v;
                        }
                        rms = Math.sqrt(sumSquares / data.length);
                    }
                    const db = rms > 0 ? 20 * Math.log10(rms) : -100;
                    const norm = (db - MIN_DB) / (MAX_DB - MIN_DB);
                    const rawTargetLevel = Math.round(Math.max(0, Math.min(1, norm)) * 100);
                    if (rawTargetLevel >= DETECT_THRESHOLD_LEVEL) {
                        lastHeardAtRef.current[deviceId] = now;
                    }
                    const lastHeardAt = lastHeardAtRef.current[deviceId];
                    const hasAudio = typeof lastHeardAt === "number" && now - lastHeardAt <= HOLD_AUDIO_MS;
                    const targetLevel = hasAudio ? rawTargetLevel : 0;
                    const prevLevel = nextLevels[deviceId] ?? 0;
                    const smoothedLevel = targetLevel === 0
                        ? 0
                        : Math.round(prevLevel + (targetLevel - prevLevel) * (targetLevel > prevLevel ? SMOOTHING_ALPHA_UP : SMOOTHING_ALPHA_DOWN));
                    if (smoothedLevel !== prevLevel) {
                        nextLevels[deviceId] = smoothedLevel;
                        levelsChanged = true;
                    }
                    const prevAudio = nextAudio[deviceId] ?? false;
                    if (hasAudio !== prevAudio) {
                        nextAudio[deviceId] = hasAudio;
                        audioChanged = true;
                    }
                }
                if (levelsChanged) {
                    levelByDeviceIdRef.current = nextLevels;
                    setLevelByDeviceId(nextLevels);
                }
                if (audioChanged) {
                    audioDetectedByDeviceIdRef.current = nextAudio;
                    setAudioDetectedByDeviceId(nextAudio);
                }
            }
            animationFrameRef.current = requestAnimationFrame(tick);
        };
        animationFrameRef.current = requestAnimationFrame(tick);
    };
    useEffect(() => {
        if (!open)
            return;
        void loadDevices();
        return () => cleanupMonitoring();
    }, [open]);
    useEffect(() => {
        if (!open)
            return;
        if (hasPermission !== true)
            return;
        if (!devices.length)
            return;
        const allowed = new Set(devices.map((d) => d.deviceId));
        for (const existingId of Object.keys(streamsByDeviceIdRef.current)) {
            if (!allowed.has(existingId)) {
                stopMonitoringDevice(existingId);
            }
        }
        startMetersLoop();
        void Promise.allSettled(devices.map((d) => startMonitoringDevice(d.deviceId)));
    }, [open, devices, hasPermission]);
    const getMicIconClassName = (deviceId: string | null | undefined) => {
        if (!deviceId)
            return "text-muted-foreground/60";
        return audioDetectedByDeviceId[deviceId] ? "text-success" : "text-destructive";
    };
    const getStatusLabel = (deviceId: string) => {
        return audioDetectedByDeviceId[deviceId] ? "Captando áudio" : "Sem áudio detectado";
    };
    const getStatusClassName = (deviceId: string) => {
        return audioDetectedByDeviceId[deviceId] ? "text-success" : "text-destructive";
    };
    const deviceCountLabel = useMemo(() => {
        const count = devices.length;
        return `${count} ${count === 1 ? "dispositivo encontrado" : "dispositivos encontrados"}`;
    }, [devices.length]);
    const handleSelectDevice = (deviceId: string) => {
        if (!deviceId)
            return;
        localStorage.setItem(MIC_STORAGE_KEY, deviceId);
        onChange(deviceId);
    };
    const VolumeMeterBars = (props: {
        level: number;
        colorClassName: string;
    }) => {
        const { level, colorClassName } = props;
        const safeLevel = Number.isFinite(level) ? Math.max(0, Math.min(100, level)) : 0;
        const segment = 100 / 8;
        return (<div className="flex shrink-0 items-center justify-end gap-[3px] h-5 w-[60px]">
        {[...Array(8)].map((_, i) => {
                const low = i * segment;
                const fill = Math.max(0, Math.min(1, (safeLevel - low) / segment));
                const isOn = fill > 0;
                const opacity = isOn ? 0.35 + 0.65 * fill : 1;
                return (<div key={i} className={cn("w-[3px] rounded-full transition-[background-color,opacity] duration-150 border-[0.5px] border-border/40", isOn ? cn(colorClassName, "border-none") : "bg-muted")} style={{ height: "100%", opacity }}/>);
            })}
      </div>);
    };
    return (<DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>{children}</DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-[95vw] sm:w-[450px] p-2 overflow-hidden">
        <DropdownMenuLabel className="flex items-center gap-2">
          <Mic className="h-4 w-4 text-primary"/>
          Selecionar microfone
        </DropdownMenuLabel>

        <div className="px-2 pb-2">
          <span className="text-xs text-muted-foreground">{deviceCountLabel}</span>
          {hasPermission === false && (<p className="mt-2 text-[11px] text-warning bg-warning/10 p-2 rounded border border-warning/20">
              Acesso negado. Permita o uso do microfone no navegador para listar os dispositivos disponíveis.
            </p>)}
        </div>

        <DropdownMenuSeparator />

        <div className="max-h-[300px] w-full overflow-y-auto overflow-x-hidden pr-1">
          <div className="flex min-w-0 flex-col gap-2 p-1">
            {isLoading ? (<div className="py-6 text-center text-sm text-muted-foreground">Carregando dispositivos…</div>) : devices.length ? (devices.map((d) => {
            const isSelected = d.deviceId === value;
            const isReady = micReadyByDeviceId[d.deviceId] === true;
            const level = isReady ? levelByDeviceId[d.deviceId] ?? 0 : 0;
            const hasAudio = audioDetectedByDeviceId[d.deviceId] === true;
            const meterColor = hasAudio ? "bg-success" : "bg-destructive";
            return (<DropdownMenuItem key={d.deviceId} onSelect={() => handleSelectDevice(d.deviceId)} className="p-0 cursor-pointer focus:bg-transparent">
                    <div className={cn("w-full max-w-full overflow-hidden rounded-lg border p-3 text-left transition-colors", "hover:bg-muted/30", isSelected ? "border-primary bg-primary/5" : "border-border bg-transparent")}>
                      <div className="flex min-w-0 items-center justify-between gap-3">
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <Mic className={cn("h-5 w-5", getMicIconClassName(d.deviceId))}/>
                          <div className="min-w-0 flex-1">
                            <div className={cn("truncate text-sm leading-snug", isSelected && "font-semibold")}>
                              {d.label}
                            </div>
                            <div className={cn("text-[11px] leading-snug", getStatusClassName(d.deviceId))}>
                              {getStatusLabel(d.deviceId)}
                            </div>
                          </div>
                        </div>

                        <VolumeMeterBars level={level} colorClassName={meterColor}/>
                      </div>
                    </div>
                  </DropdownMenuItem>);
        })) : (<div className="py-6 text-center text-sm text-muted-foreground">Nenhum microfone encontrado</div>)}
          </div>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>);
}
