'use client';
import { useState, useRef, useEffect, useCallback } from 'react';
import { cn } from '@/lib/utils';
export interface SegmentedControlOption<T extends string> {
    value: T;
    label: string;
}
interface SegmentedControlProps<T extends string> {
    options: SegmentedControlOption<T>[];
    value: T;
    onChange: (value: T) => void;
    className?: string;
    'aria-label'?: string;
}
export function SegmentedControl<T extends string>({ options, value, onChange, className, 'aria-label': ariaLabel, }: SegmentedControlProps<T>) {
    const [pillStyle, setPillStyle] = useState<{
        left: number;
        width: number;
    }>({
        left: 0,
        width: 0,
    });
    const containerRef = useRef<HTMLDivElement>(null);
    const buttonRefs = useRef<Map<T, HTMLButtonElement>>(new Map());
    const updatePillPosition = useCallback(() => {
        const activeButton = buttonRefs.current.get(value);
        const container = containerRef.current;
        if (activeButton && container) {
            const containerRect = container.getBoundingClientRect();
            const buttonRect = activeButton.getBoundingClientRect();
            setPillStyle({
                left: buttonRect.left - containerRect.left,
                width: buttonRect.width,
            });
        }
    }, [value]);
    useEffect(() => {
        const rafId = requestAnimationFrame(() => {
            updatePillPosition();
        });
        window.addEventListener('resize', updatePillPosition);
        return () => {
            cancelAnimationFrame(rafId);
            window.removeEventListener('resize', updatePillPosition);
        };
    }, [value, updatePillPosition]);
    useEffect(() => {
        const timeoutId = setTimeout(updatePillPosition, 100);
        return () => clearTimeout(timeoutId);
    }, []);
    const handleKeyDown = (e: React.KeyboardEvent, currentValue: T) => {
        const currentIndex = options.findIndex((opt) => opt.value === currentValue);
        let nextIndex = currentIndex;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
            e.preventDefault();
            nextIndex = currentIndex > 0 ? currentIndex - 1 : options.length - 1;
        }
        else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
            e.preventDefault();
            nextIndex = currentIndex < options.length - 1 ? currentIndex + 1 : 0;
        }
        if (nextIndex !== currentIndex) {
            const nextOption = options[nextIndex];
            onChange(nextOption.value);
            buttonRefs.current.get(nextOption.value)?.focus();
        }
    };
    return (<div ref={containerRef} role="radiogroup" aria-label={ariaLabel} className={cn('relative inline-flex items-center gap-1 rounded-lg border border-border bg-muted/30 p-1', className)}>
      
      <div className="absolute top-1 h-[calc(100%-0.5rem)] rounded-md bg-background shadow-sm transition-all duration-200 ease-out" style={{
            left: `${pillStyle.left}px`,
            width: `${pillStyle.width}px`,
        }} aria-hidden="true"/>

      
      {options.map((option) => {
            const isActive = value === option.value;
            return (<button key={option.value} ref={(el) => {
                    if (el)
                        buttonRefs.current.set(option.value, el);
                }} role="radio" aria-checked={isActive} onClick={() => onChange(option.value)} onKeyDown={(e) => handleKeyDown(e, option.value)} tabIndex={isActive ? 0 : -1} className={cn('relative z-10 min-h-[2.75rem] px-4 py-2 text-sm font-medium transition-all duration-200 ease-out', 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background', 'rounded-md', isActive
                    ? 'text-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:scale-[1.01]')}>
            {option.label}
          </button>);
        })}
    </div>);
}
