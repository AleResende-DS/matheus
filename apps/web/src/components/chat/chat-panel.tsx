import { useRef, useEffect, useState, KeyboardEvent } from 'react';
import { X, Send } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { ChatMessage } from './chat-message';
import { ToolStatusIndicator } from './tool-status-indicator';
import { TypingIndicator } from './typing-indicator';
import type { ChatMessage as ChatMessageType } from '@/stores/chat-store';
interface ChatPanelProps {
    messages: ChatMessageType[];
    isStreaming: boolean;
    streamingContent: string;
    currentToolStatus: string | null;
    onSend: (message: string) => void;
    onClose: () => void;
    onHeaderClick?: () => void;
}
export function ChatPanel({ messages, isStreaming, streamingContent, currentToolStatus, onSend, onClose, onHeaderClick, }: ChatPanelProps) {
    const [input, setInput] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, streamingContent, currentToolStatus]);
    useEffect(() => {
        inputRef.current?.focus();
    }, []);
    const handleSend = () => {
        if (!input.trim() || isStreaming)
            return;
        onSend(input);
        setInput('');
    };
    const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };
    return (<div className="flex h-[500px] w-[380px] flex-col overflow-hidden rounded-xl border bg-background shadow-2xl">
      
      <div onClick={onHeaderClick} className="flex cursor-pointer items-center justify-between border-b px-4 py-3 transition-colors hover:bg-muted/50">
        <div className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-green-500"/>
          <span className="text-sm font-semibold">Assistente Yourbrand</span>
        </div>
        <button onClick={(e) => {
            e.stopPropagation();
            onClose();
        }} className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground">
          <X className="h-4 w-4"/>
        </button>
      </div>

      
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.length === 0 && (<div className="flex h-full items-center justify-center">
            <p className="text-center text-sm text-muted-foreground">
              Pergunte sobre medicamentos, protocolos, dosagens ou peça para gerar documentos.
            </p>
          </div>)}

        {messages.map((msg) => (<ChatMessage key={msg.id} message={msg}/>))}

        
        {isStreaming && streamingContent && (<div className="flex justify-start">
            <div className="max-w-[85%] rounded-lg bg-muted px-3 py-2 text-sm">
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <ReactMarkdown>{streamingContent}</ReactMarkdown>
                <span className="animate-pulse">▊</span>
              </div>
            </div>
          </div>)}

        
        {isStreaming && currentToolStatus && !streamingContent && (<ToolStatusIndicator label={currentToolStatus}/>)}

        
        {isStreaming && !streamingContent && !currentToolStatus && (<TypingIndicator />)}

        <div ref={messagesEndRef}/>
      </div>

      
      <div className="flex items-center gap-2 border-t px-4 py-3">
        <input ref={inputRef} type="text" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={handleKeyDown} placeholder="Pergunte algo..." disabled={isStreaming} className="flex-1 rounded-lg border bg-muted px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus:ring-1 focus:ring-primary disabled:opacity-50"/>
        <button onClick={handleSend} disabled={isStreaming || !input.trim()} className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
          <Send className="h-4 w-4"/>
        </button>
      </div>
    </div>);
}
