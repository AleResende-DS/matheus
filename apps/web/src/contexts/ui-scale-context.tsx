'use client';
import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
type UIScale = 'compact' | 'normal' | 'comfortable';
interface UIScaleContextType {
    scale: UIScale;
    setScale: (scale: UIScale) => void;
}
const UIScaleContext = createContext<UIScaleContextType | undefined>(undefined);
const STORAGE_KEY = 'yourbrand-ui-scale';
const SCALE_VALUES = {
    compact: 0.9,
    normal: 1.0,
    comfortable: 1.1,
} as const;
function getStoredScale(): UIScale {
    if (typeof window === 'undefined')
        return 'normal';
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored === 'compact' || stored === 'normal' || stored === 'comfortable') {
            return stored;
        }
    }
    catch (e) {
        console.error('Error reading UI scale from localStorage:', e);
    }
    return 'normal';
}
function applyScaleToRoot(scale: UIScale) {
    if (typeof window === 'undefined')
        return;
    const root = document.documentElement;
    const scaleValue = SCALE_VALUES[scale];
    root.style.setProperty('--scale-text', scaleValue.toString());
    root.style.setProperty('--scale-spacing', scaleValue.toString());
    root.style.setProperty('--scale-component', scaleValue.toString());
}
export function UIScaleProvider({ children }: {
    children: ReactNode;
}) {
    const [scale, setScaleState] = useState<UIScale>('normal');
    const [mounted, setMounted] = useState(false);
    useEffect(() => {
        setMounted(true);
        const stored = getStoredScale();
        setScaleState(stored);
        applyScaleToRoot(stored);
    }, []);
    const setScale = (newScale: UIScale) => {
        setScaleState(newScale);
        try {
            localStorage.setItem(STORAGE_KEY, newScale);
        }
        catch (e) {
            console.error('Error saving UI scale to localStorage:', e);
        }
        applyScaleToRoot(newScale);
    };
    if (!mounted) {
        return <>{children}</>;
    }
    return (<UIScaleContext.Provider value={{ scale, setScale }}>
      {children}
    </UIScaleContext.Provider>);
}
export function useUIScale() {
    const context = useContext(UIScaleContext);
    if (context === undefined) {
        throw new Error('useUIScale must be used within a UIScaleProvider');
    }
    return context;
}
