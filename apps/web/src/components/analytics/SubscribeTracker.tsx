"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { api } from "@/lib/api";
import { isTrackingEnabled, pushDataLayer } from "@/lib/analytics/gtm";
const SUBSCRIBE_EVENT_STATUSES = new Set(["TRIAL", "ACTIVE"]);
const SUBSCRIBE_DEDUP_PREFIX = "gtm_subscribe_tracked_";
const SUBSCRIBE_LOCK_PREFIX = "gtm_subscribe_lock_";
const SUBSCRIBE_LOCK_TTL_MS = 15000;
const RETRY_DELAYS_MS = [0, 1500, 3000];
const inFlightSubscribeSessions = new Set<string>();
const runtimeTrackedSubscribeSessions = new Set<string>();
type SubscribeLockPayload = {
    ownerId: string;
    timestamp: number;
};
function wait(ms: number): Promise<void> {
    return new Promise((resolve) => {
        setTimeout(resolve, ms);
    });
}
function parseSubscribeLock(raw: string | null): SubscribeLockPayload | null {
    if (!raw) {
        return null;
    }
    try {
        const parsed = JSON.parse(raw) as SubscribeLockPayload;
        if (typeof parsed !== "object" ||
            parsed === null ||
            typeof parsed.ownerId !== "string" ||
            typeof parsed.timestamp !== "number") {
            return null;
        }
        return parsed;
    }
    catch {
        return null;
    }
}
function isSubscribeLockValid(lock: SubscribeLockPayload): boolean {
    return Date.now() - lock.timestamp < SUBSCRIBE_LOCK_TTL_MS;
}
function acquireSubscribeLock(lockKey: string, ownerId: string): boolean {
    try {
        const existingLock = parseSubscribeLock(window.localStorage.getItem(lockKey));
        if (existingLock && isSubscribeLockValid(existingLock) && existingLock.ownerId !== ownerId) {
            return false;
        }
        const lockPayload: SubscribeLockPayload = {
            ownerId,
            timestamp: Date.now(),
        };
        window.localStorage.setItem(lockKey, JSON.stringify(lockPayload));
        const confirmedLock = parseSubscribeLock(window.localStorage.getItem(lockKey));
        return confirmedLock?.ownerId === ownerId;
    }
    catch {
        return true;
    }
}
function hasSubscribeLockOwnership(lockKey: string, ownerId: string): boolean {
    try {
        const lock = parseSubscribeLock(window.localStorage.getItem(lockKey));
        return Boolean(lock && isSubscribeLockValid(lock) && lock.ownerId === ownerId);
    }
    catch {
        return true;
    }
}
function releaseSubscribeLock(lockKey: string, ownerId: string): void {
    try {
        const lock = parseSubscribeLock(window.localStorage.getItem(lockKey));
        if (lock?.ownerId === ownerId) {
            window.localStorage.removeItem(lockKey);
        }
    }
    catch {
    }
}
function centsToCurrencyValue(cents: number): number {
    const safeCents = Number.isFinite(cents) ? cents : 0;
    return Number((safeCents / 100).toFixed(2));
}
function clearSubscribeQueryParams(): void {
    try {
        const url = new URL(window.location.href);
        url.searchParams.delete("success");
        url.searchParams.delete("session_id");
        const nextUrl = `${url.pathname}${url.search}${url.hash}`;
        window.history.replaceState(window.history.state, "", nextUrl);
    }
    catch {
    }
}
export function SubscribeTracker() {
    const pathname = usePathname();
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const success = params.get("success");
        const sessionId = params.get("session_id");
        if (success !== "true" || !sessionId || !isTrackingEnabled()) {
            return;
        }
        const dedupKey = `${SUBSCRIBE_DEDUP_PREFIX}${sessionId}`;
        const lockKey = `${SUBSCRIBE_LOCK_PREFIX}${sessionId}`;
        const lockOwnerId = `lock_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
        if (runtimeTrackedSubscribeSessions.has(sessionId)) {
            clearSubscribeQueryParams();
            return;
        }
        if (inFlightSubscribeSessions.has(sessionId)) {
            return;
        }
        try {
            if (window.localStorage.getItem(dedupKey) ||
                window.sessionStorage.getItem(dedupKey)) {
                runtimeTrackedSubscribeSessions.add(sessionId);
                clearSubscribeQueryParams();
                return;
            }
        }
        catch {
        }
        if (!acquireSubscribeLock(lockKey, lockOwnerId)) {
            return;
        }
        inFlightSubscribeSessions.add(sessionId);
        let cancelled = false;
        const trackSubscribe = async () => {
            try {
                for (const delay of RETRY_DELAYS_MS) {
                    if (delay > 0) {
                        await wait(delay);
                    }
                    if (cancelled) {
                        return;
                    }
                    try {
                        if (!hasSubscribeLockOwnership(lockKey, lockOwnerId)) {
                            return;
                        }
                        const status = await api.getBillingStatus();
                        if (!SUBSCRIBE_EVENT_STATUSES.has(status.plan.status)) {
                            continue;
                        }
                        const currency = (status.billing.currency || "BRL").toUpperCase();
                        const value = centsToCurrencyValue(status.billing.estimatedAmount);
                        runtimeTrackedSubscribeSessions.add(sessionId);
                        pushDataLayer("Subscribe", {
                            session_id: sessionId,
                            event_id: sessionId,
                            currency,
                            value,
                        });
                        try {
                            const timestamp = new Date().toISOString();
                            window.localStorage.setItem(dedupKey, timestamp);
                            window.sessionStorage.setItem(dedupKey, timestamp);
                        }
                        catch {
                        }
                        clearSubscribeQueryParams();
                        return;
                    }
                    catch {
                    }
                }
            }
            finally {
                inFlightSubscribeSessions.delete(sessionId);
                releaseSubscribeLock(lockKey, lockOwnerId);
            }
        };
        void trackSubscribe();
        return () => {
            cancelled = true;
        };
    }, [pathname]);
    return null;
}
