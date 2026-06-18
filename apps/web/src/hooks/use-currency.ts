"use client";
import { useState, useEffect, useCallback } from "react";
const EXCHANGE_RATE_KEY = "exchangeRateUsdToBrl";
const CURRENCY_KEY = "preferredCurrency";
const DEFAULT_RATE = 5.5;
export type Currency = "USD" | "BRL";
export function useExchangeRate() {
    const [rate, setRate] = useState(DEFAULT_RATE);
    useEffect(() => {
        const stored = localStorage.getItem(EXCHANGE_RATE_KEY);
        if (stored) {
            const parsed = parseFloat(stored);
            if (!isNaN(parsed) && parsed > 0)
                setRate(parsed);
        }
    }, []);
    useEffect(() => {
        function onStorage(e: StorageEvent) {
            if (e.key === EXCHANGE_RATE_KEY && e.newValue) {
                const parsed = parseFloat(e.newValue);
                if (!isNaN(parsed) && parsed > 0)
                    setRate(parsed);
            }
        }
        window.addEventListener("storage", onStorage);
        return () => window.removeEventListener("storage", onStorage);
    }, []);
    return rate;
}
export function useCurrency() {
    const [currency, setCurrencyState] = useState<Currency>("USD");
    const rate = useExchangeRate();
    useEffect(() => {
        const stored = localStorage.getItem(CURRENCY_KEY);
        if (stored === "BRL" || stored === "USD")
            setCurrencyState(stored);
    }, []);
    const setCurrency = useCallback((c: Currency) => {
        setCurrencyState(c);
        localStorage.setItem(CURRENCY_KEY, c);
    }, []);
    const convert = useCallback((usdValue: number) => (currency === "BRL" ? usdValue * rate : usdValue), [currency, rate]);
    const formatCost = useCallback((value: number | null | undefined) => {
        const v = value ?? 0;
        const converted = currency === "BRL" ? v * rate : v;
        const symbol = currency === "BRL" ? "R$" : "$";
        return `${symbol} ${converted.toFixed(2)}`;
    }, [currency, rate]);
    return { currency, setCurrency, convert, formatCost, rate };
}
