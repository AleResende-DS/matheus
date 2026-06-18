"use client";
import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333";
export function useNotificationEvents() {
    const queryClient = useQueryClient();
    const queryClientRef = useRef(queryClient);
    queryClientRef.current = queryClient;
    useEffect(() => {
        let eventSource: EventSource | null = null;
        let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
        let unmounted = false;
        const connect = () => {
            if (unmounted)
                return;
            eventSource = new EventSource(`${API_URL}/api/notifications/events`, { withCredentials: true });
            eventSource.onmessage = (e) => {
                try {
                    const event = JSON.parse(e.data as string) as {
                        type: string;
                        data?: unknown;
                    };
                    if (event.type === "notification_created") {
                        queryClientRef.current.invalidateQueries({ queryKey: ["notifications"] });
                        queryClientRef.current.invalidateQueries({ queryKey: ["notifications", "unread-count"] });
                    }
                }
                catch {
                }
            };
            eventSource.onerror = () => {
                eventSource?.close();
                eventSource = null;
                if (!unmounted) {
                    reconnectTimer = setTimeout(connect, 5000);
                }
            };
        };
        connect();
        return () => {
            unmounted = true;
            if (reconnectTimer)
                clearTimeout(reconnectTimer);
            eventSource?.close();
        };
    }, []);
}
