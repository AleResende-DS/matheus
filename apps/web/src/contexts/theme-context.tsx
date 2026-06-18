'use client';
import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
type Theme = 'light' | 'dark' | 'system';
interface ThemeContextType {
    theme: Theme;
    setTheme: (theme: Theme) => void;
    resolvedTheme: 'light' | 'dark';
}
const ThemeContext = createContext<ThemeContextType | undefined>(undefined);
const STORAGE_KEY = 'yourbrand-theme';
function getSystemTheme(): 'light' | 'dark' {
    if (typeof window === 'undefined')
        return 'light';
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
function getStoredTheme(): Theme {
    if (typeof window === 'undefined')
        return 'system';
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored === 'light' || stored === 'dark' || stored === 'system') {
            return stored;
        }
    }
    catch (e) {
        console.error('Error reading theme from localStorage:', e);
    }
    return 'system';
}
export function ThemeProvider({ children }: {
    children: ReactNode;
}) {
    const [theme, setThemeState] = useState<Theme>('system');
    const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>('light');
    const [mounted, setMounted] = useState(false);
    useEffect(() => {
        setMounted(true);
        const stored = getStoredTheme();
        setThemeState(stored);
        const resolved = stored === 'system' ? getSystemTheme() : stored;
        setResolvedTheme(resolved);
        const root = document.documentElement;
        if (resolved === 'dark') {
            root.classList.add('dark');
        }
        else {
            root.classList.remove('dark');
        }
    }, []);
    useEffect(() => {
        if (!mounted)
            return;
        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
        const handleChange = (e: MediaQueryListEvent) => {
            if (theme === 'system') {
                const newResolved = e.matches ? 'dark' : 'light';
                setResolvedTheme(newResolved);
                const root = document.documentElement;
                if (newResolved === 'dark') {
                    root.classList.add('dark');
                }
                else {
                    root.classList.remove('dark');
                }
            }
        };
        mediaQuery.addEventListener('change', handleChange);
        return () => mediaQuery.removeEventListener('change', handleChange);
    }, [theme, mounted]);
    const setTheme = (newTheme: Theme) => {
        setThemeState(newTheme);
        try {
            localStorage.setItem(STORAGE_KEY, newTheme);
        }
        catch (e) {
            console.error('Error saving theme to localStorage:', e);
        }
        const resolved = newTheme === 'system' ? getSystemTheme() : newTheme;
        setResolvedTheme(resolved);
        const root = document.documentElement;
        if (resolved === 'dark') {
            root.classList.add('dark');
        }
        else {
            root.classList.remove('dark');
        }
    };
    if (!mounted) {
        return <>{children}</>;
    }
    return (<ThemeContext.Provider value={{ theme, setTheme, resolvedTheme }}>
      {children}
    </ThemeContext.Provider>);
}
export function useTheme() {
    const context = useContext(ThemeContext);
    if (context === undefined) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
}
