export type SseEvent = {
    event: string;
    data: string;
};
export class SseHttpError extends Error {
    status: number;
    constructor(status: number, statusText: string) {
        super(`SSE failed: ${status} ${statusText}`);
        this.status = status;
    }
}
type ConnectSseParams = {
    url: string;
    headers?: Record<string, string>;
    onEvent: (evt: SseEvent) => void;
    onError?: (err: unknown) => void;
    signal?: AbortSignal;
};
export async function connectSse(params: ConnectSseParams) {
    const controller = new AbortController();
    const signal = params.signal
        ? anySignal([params.signal, controller.signal])
        : controller.signal;
    const res = await fetch(params.url, {
        method: "GET",
        headers: {
            Accept: "text/event-stream",
            ...(params.headers ?? {}),
        },
        credentials: "include",
        signal,
    });
    if (!res.ok) {
        throw new SseHttpError(res.status, res.statusText);
    }
    const reader = res.body?.getReader();
    if (!reader) {
        throw new Error("SSE response has no body");
    }
    const decoder = new TextDecoder("utf-8");
    let buffer = "";
    const readLoop = async () => {
        try {
            while (true) {
                const { value, done } = await reader.read();
                if (done)
                    break;
                buffer += decoder.decode(value, { stream: true });
                buffer = buffer.replace(/\r/g, "");
                let idx: number;
                while ((idx = buffer.indexOf("\n\n")) !== -1) {
                    const raw = buffer.slice(0, idx);
                    buffer = buffer.slice(idx + 2);
                    const evt = parseSseBlock(raw);
                    if (evt)
                        params.onEvent(evt);
                }
            }
        }
        catch (err) {
            if ((err as any)?.name === "AbortError")
                return;
            params.onError?.(err);
            throw err;
        }
    };
    const promise = readLoop();
    return {
        close: () => controller.abort(),
        done: () => promise,
    };
}
function parseSseBlock(block: string): SseEvent | null {
    const lines = block
        .split("\n")
        .map((l) => l.trimEnd())
        .filter((l) => l.length > 0 && !l.startsWith(":"));
    let event = "message";
    const dataLines: string[] = [];
    for (const line of lines) {
        if (line.startsWith("event:")) {
            event = line.slice("event:".length).trim() || "message";
            continue;
        }
        if (line.startsWith("data:")) {
            dataLines.push(line.slice("data:".length).trimStart());
            continue;
        }
    }
    if (dataLines.length === 0)
        return null;
    return { event, data: dataLines.join("\n") };
}
function anySignal(signals: AbortSignal[]): AbortSignal {
    const controller = new AbortController();
    const onAbort = () => controller.abort();
    for (const s of signals) {
        if (s.aborted) {
            controller.abort();
            break;
        }
        s.addEventListener("abort", onAbort, { once: true });
    }
    return controller.signal;
}
