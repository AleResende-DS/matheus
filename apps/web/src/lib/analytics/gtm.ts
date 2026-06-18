type DataLayerPayload = Record<string, unknown>;
const DEFAULT_GTM_ID = "GTM-XXXXXXX";
const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID?.trim() || DEFAULT_GTM_ID;
declare global {
    interface Window {
        dataLayer?: DataLayerPayload[];
    }
}
function hasGtmId(): boolean {
    return Boolean(GTM_ID);
}
export function isTrackingEnabled(): boolean {
    if (typeof window === "undefined") {
        return false;
    }
    return process.env.NODE_ENV === "production" && hasGtmId();
}
export function pushDataLayer(event: string, payload: DataLayerPayload = {}): void {
    if (!event || !isTrackingEnabled()) {
        return;
    }
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
        event,
        ...payload,
    });
}
