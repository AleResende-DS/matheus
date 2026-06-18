'use client';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { ChatPanel } from './chat-panel';
import { useConsultationChat } from '@/hooks/use-consultation-chat';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, } from '@/components/ui/tooltip';
const DRAG_THRESHOLD = 5;
const MIN_Y = 80;
const VIEWPORT_MARGIN = 8;
const PANEL_HEIGHT = 500;
const GENIE_DURATION = 420;
type PanelState = 'closed' | 'opening' | 'open' | 'closing';
interface ChatBubbleProps {
    consultationId: string;
}
export function ChatBubble({ consultationId }: ChatBubbleProps) {
    const { messages, isOpen, unreadCount, isStreaming, currentToolStatus, streamingContent, sendMessage, toggle, close, } = useConsultationChat(consultationId);
    const containerRef = useRef<HTMLDivElement | null>(null);
    const gradientId = useId();
    const glowId = `${gradientId}-glow`;
    const shimmerClipId = `${gradientId}-clip`;
    const [panelState, setPanelState] = useState<PanelState>('closed');
    const panelMounted = panelState !== 'closed';
    useEffect(() => {
        if (isOpen && (panelState === 'closed' || panelState === 'closing')) {
            setPanelState('opening');
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    setPanelState('open');
                });
            });
        }
        else if (!isOpen && (panelState === 'open' || panelState === 'opening')) {
            setPanelState('closing');
            const timer = setTimeout(() => setPanelState('closed'), GENIE_DURATION);
            return () => clearTimeout(timer);
        }
    }, [isOpen]);
    const [positionY, setPositionY] = useState(() => {
        if (typeof window === 'undefined')
            return 0;
        const saved = localStorage.getItem('yourbrand:chat-bubble-y');
        return saved ? Number(saved) : Math.round(window.innerHeight * 0.75);
    });
    const dragRef = useRef(false);
    const positionRef = useRef(positionY);
    positionRef.current = positionY;
    const handlePointerDown = useCallback((e: React.PointerEvent) => {
        e.preventDefault();
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
        const startY = e.clientY;
        const startPos = positionRef.current;
        dragRef.current = false;
        const handlePointerMove = (ev: PointerEvent) => {
            const deltaY = ev.clientY - startY;
            if (Math.abs(deltaY) >= DRAG_THRESHOLD) {
                dragRef.current = true;
            }
            const maxY = window.innerHeight - MIN_Y;
            const newY = Math.max(MIN_Y, Math.min(maxY, startPos + deltaY));
            setPositionY(newY);
        };
        const handlePointerUp = () => {
            document.removeEventListener('pointermove', handlePointerMove);
            document.removeEventListener('pointerup', handlePointerUp);
            localStorage.setItem('yourbrand:chat-bubble-y', String(positionRef.current));
        };
        document.addEventListener('pointermove', handlePointerMove);
        document.addEventListener('pointerup', handlePointerUp);
    }, []);
    const handleCloudClick = () => {
        if (dragRef.current) {
            dragRef.current = false;
            return;
        }
        toggle();
    };
    const panelStyle = useMemo(() => {
        if (!panelMounted)
            return {};
        const panelTop = -PANEL_HEIGHT / 2;
        const absoluteTop = positionY + panelTop;
        let adjustedTop = panelTop;
        if (absoluteTop < VIEWPORT_MARGIN) {
            adjustedTop = panelTop + (VIEWPORT_MARGIN - absoluteTop);
        }
        const absoluteBottom = positionY + adjustedTop + PANEL_HEIGHT;
        const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 800;
        if (absoluteBottom > viewportHeight - VIEWPORT_MARGIN) {
            adjustedTop = adjustedTop - (absoluteBottom - (viewportHeight - VIEWPORT_MARGIN));
        }
        return {
            top: `${adjustedTop}px`,
            right: '56px',
        };
    }, [panelMounted, positionY]);
    useEffect(() => {
        if (!isOpen)
            return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                close();
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, close]);
    useEffect(() => {
        if (!isOpen)
            return;
        const handleClickOutside = (e: MouseEvent) => {
            if (containerRef.current &&
                !containerRef.current.contains(e.target as Node)) {
                close();
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen, close]);
    useEffect(() => {
        const handleResize = () => {
            setPositionY((prev) => {
                const maxY = window.innerHeight - MIN_Y;
                const clamped = Math.max(MIN_Y, Math.min(maxY, prev));
                if (clamped !== prev) {
                    localStorage.setItem('yourbrand:chat-bubble-y', String(clamped));
                }
                return clamped;
            });
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);
    return (<div ref={containerRef} className="fixed right-0 z-50" style={{ top: `${positionY}px` }}>
      
      {panelMounted && (<div className="absolute pointer-events-auto" style={{
                ...panelStyle,
                perspective: '800px',
            }}>
          <div style={{
                transformOrigin: 'calc(100% + 28px) 50%',
                transitionProperty: 'transform, opacity',
                transitionDuration: `${GENIE_DURATION}ms`,
                transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                opacity: panelState === 'open' ? 1 : 0,
                transform: panelState === 'open'
                    ? 'scale(1) translateX(0) translateY(0) rotateY(0deg) scaleX(1)'
                    : 'scale(0.15) translateX(120px) translateY(40px) rotateY(-35deg) scaleX(0.4)',
            }}>
            <ChatPanel messages={messages} isStreaming={isStreaming} streamingContent={streamingContent} currentToolStatus={currentToolStatus} onSend={sendMessage} onClose={close} onHeaderClick={close}/>
          </div>
        </div>)}

      
      <TooltipProvider delayDuration={400}>
        <Tooltip open={isOpen ? false : undefined}>
          <TooltipTrigger asChild>
      <button onPointerDown={handlePointerDown} onClick={handleCloudClick} className={cn('group relative flex items-center justify-center cursor-grab active:cursor-grabbing', 'transition-all ease-out duration-300', 'animate__animated animate__bounceInRight animate__slow', isOpen
            ? 'scale-100 opacity-100'
            : 'scale-[0.85] opacity-70 hover:scale-100 hover:opacity-100', 'active:scale-[0.92]', unreadCount > 0 && 'scale-100 opacity-100')} aria-label="Abrir assistente YourBrand">
        <svg width="72" height="60" viewBox="0 0 120 80" className={cn('transition-all duration-300 ease-out', 'drop-shadow-[0_2px_8px_rgba(124,58,237,0.2)]', 'group-hover:drop-shadow-[0_4px_16px_rgba(124,58,237,0.4)]', 'group-hover:-translate-x-3', isOpen && 'drop-shadow-[0_4px_16px_rgba(124,58,237,0.4)] -translate-x-3')} style={{ marginRight: '-36px' }}>
          <defs>
            
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#c4b5fd"/>
              <stop offset="40%" stopColor="#8b5cf6"/>
              <stop offset="100%" stopColor="#6d28d9"/>
            </linearGradient>

            
            <radialGradient id={glowId} cx="35%" cy="35%" r="55%">
              <stop offset="0%" stopColor="#ede9fe" stopOpacity="0.4"/>
              <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0"/>
            </radialGradient>

            
            <linearGradient id={`${gradientId}-shimmer`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="white" stopOpacity="0"/>
              <stop offset="50%" stopColor="white" stopOpacity="0.5"/>
              <stop offset="100%" stopColor="white" stopOpacity="0"/>
            </linearGradient>

            
            <clipPath id={shimmerClipId}>
              <path d="M25,58 a16,16 0 0,1 5,-28 a20,20 0 0,1 32,-10 a16,16 0 0,1 28,2 a18,18 0 0,1 12,28 a14,14 0 0,1-10,18 Q82,72 60,70 Q38,74 28,66 A14,14 0 0,1 25,58 Z"/>
            </clipPath>
          </defs>

          
          
          <rect x="22" y="36" rx="16" ry="16" width="76" height="34" fill={`url(#${gradientId})`}/>
          
          <circle cx="36" cy="36" r="18" fill={`url(#${gradientId})`}/>
          
          <circle cx="58" cy="26" r="22" fill={`url(#${gradientId})`}/>
          
          <circle cx="82" cy="32" r="17" fill={`url(#${gradientId})`}/>

          
          <rect x="22" y="36" rx="16" ry="16" width="76" height="34" fill={`url(#${glowId})`}/>
          <circle cx="36" cy="36" r="18" fill={`url(#${glowId})`}/>
          <circle cx="58" cy="26" r="22" fill={`url(#${glowId})`}/>
          <circle cx="82" cy="32" r="17" fill={`url(#${glowId})`}/>

          
          <g clipPath={`url(#${shimmerClipId})`}>
            <rect x="-40" y="0" width="40" height="80" fill={`url(#${gradientId}-shimmer)`} opacity="0.3" className="animate-[shimmerSweep_3s_ease-in-out_infinite]"/>
          </g>

          
          <ellipse cx="50" cy="22" rx="12" ry="6" fill="white" opacity="0.13" transform="rotate(-8 50 22)"/>
          <ellipse cx="34" cy="32" rx="6" ry="4" fill="white" opacity="0.09"/>
        </svg>

        
        <div className={cn('absolute top-1/2 -translate-y-1/2 transition-all duration-300', 'group-hover:scale-110')} style={{ left: '18px' }}>
          <div className={cn('transition-transform duration-200', isOpen && 'rotate-90')}>
            {isOpen ? (<X className="h-[18px] w-[18px] text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.2)]"/>) : (<Sparkles className="h-[18px] w-[18px] text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.2)]"/>)}
          </div>
        </div>

        
        {unreadCount > 0 && (<span className="absolute -left-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-[11px] font-semibold text-destructive-foreground shadow-sm animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>)}
      </button>
          </TooltipTrigger>
          <TooltipContent side="left" sideOffset={8}>
            Faça perguntas sobre a consulta para o YourBrand
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>);
}
