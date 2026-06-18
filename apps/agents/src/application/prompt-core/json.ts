export function extractJsonText(raw: string): string {
    const text = String(raw ?? '').trim();
    if (!text)
        return '';
    const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced?.[1]) {
        return fenced[1].trim();
    }
    return text;
}
export function parseJsonUnknown(raw: string): unknown {
    const jsonText = extractJsonText(raw);
    if (!jsonText)
        throw new Error('Empty AI response (expected JSON)');
    try {
        return JSON.parse(jsonText) as unknown;
    }
    catch (err: any) {
        const message = String(err?.message || err);
        throw new Error(`Invalid JSON from AI: ${message}`);
    }
}
export function assertRecord(value: unknown, errMsg: string): asserts value is Record<string, unknown> {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        throw new Error(errMsg);
    }
}
export function assertString(value: unknown, errMsg: string): asserts value is string {
    if (typeof value !== 'string') {
        throw new Error(errMsg);
    }
}
export function assertStringArray(value: unknown, errMsg: string): asserts value is string[] {
    if (!Array.isArray(value) || value.some((v) => typeof v !== 'string')) {
        throw new Error(errMsg);
    }
}
