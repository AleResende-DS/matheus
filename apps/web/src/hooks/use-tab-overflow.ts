"use client";
import { useCallback, useEffect, useRef, useState } from "react";
export function useTabOverflow(itemIds: string[]) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [hiddenIds, setHiddenIds] = useState<string[]>([]);
    const recalculate = useCallback(() => {
        const container = containerRef.current;
        if (!container)
            return;
        const containerRight = container.getBoundingClientRect().right;
        const hidden: string[] = [];
        const triggers = container.querySelectorAll<HTMLElement>("[data-tab-id]");
        triggers.forEach((el) => {
            const tabId = el.getAttribute("data-tab-id");
            if (!tabId)
                return;
            const rect = el.getBoundingClientRect();
            if (rect.right > containerRight + 1) {
                hidden.push(tabId);
            }
        });
        setHiddenIds((prev) => {
            if (prev.length === hidden.length && prev.every((id, i) => id === hidden[i])) {
                return prev;
            }
            return hidden;
        });
    }, []);
    useEffect(() => {
        const container = containerRef.current;
        if (!container)
            return;
        const ro = new ResizeObserver(() => recalculate());
        ro.observe(container);
        recalculate();
        return () => ro.disconnect();
    }, [recalculate, itemIds]);
    return { containerRef, hiddenIds };
}
