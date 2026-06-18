"use client";
import { useCallback, useEffect, useRef } from 'react';
import { useChatStore, ChatMessage } from '@/stores/chat-store';
import { triggerSubscriptionBlocked } from '@/lib/api';
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333";
export function useConsultationChat(consultationId: string) {
    const store = useChatStore();
    const abortRef = useRef<AbortController | null>(null);
    useEffect(() => {
        if (!consultationId)
            return;
        const loadHistory = async () => {
            try {
                const res = await fetch(`${API_URL}/api/chat/${consultationId}/history`, { credentials: 'include' });
                if (res.ok) {
                    const data = await res.json();
                    store.setMessages(Array.isArray(data) ? data : []);
                }
            }
            catch {
            }
        };
        loadHistory();
        return () => {
            abortRef.current?.abort();
            store.reset();
        };
    }, [consultationId]);
    const sendMessage = useCallback(async (content: string) => {
        if (!content.trim() || store.isStreaming)
            return;
        const userMsg: ChatMessage = {
            id: `temp-${Date.now()}`,
            role: 'user',
            content: content.trim(),
            createdAt: new Date().toISOString(),
        };
        store.addMessage(userMsg);
        store.setStreaming(true);
        store.setStreamingContent('');
        abortRef.current = new AbortController();
        try {
            const res = await fetch(`${API_URL}/api/chat/${consultationId}/messages`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ message: content.trim() }),
                signal: abortRef.current.signal,
            });
            if (!res.ok) {
                const body = await res.json().catch(() => ({ message: 'Erro ao enviar mensagem' }));
                if (res.status === 403) {
                    triggerSubscriptionBlocked();
                }
                store.addMessage({
                    id: `error-${Date.now()}`,
                    role: 'assistant',
                    content: body.message || 'Erro ao enviar mensagem',
                    createdAt: new Date().toISOString(),
                });
                store.setStreaming(false);
                return;
            }
            const reader = res.body!.getReader();
            const decoder = new TextDecoder();
            let buffer = '';
            const toolCalls: Array<{
                tool: string;
                label: string;
            }> = [];
            while (true) {
                const { done, value } = await reader.read();
                if (done)
                    break;
                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop() ?? '';
                for (const line of lines) {
                    if (!line.startsWith('data: '))
                        continue;
                    try {
                        const event = JSON.parse(line.slice(6));
                        switch (event.type) {
                            case 'tool_status':
                                store.setToolStatus(event.label);
                                toolCalls.push({ tool: event.tool, label: event.label });
                                break;
                            case 'chunk':
                                store.appendStreamingContent(event.content);
                                break;
                            case 'done':
                                store.addMessage({
                                    id: `asst-${Date.now()}`,
                                    role: 'assistant',
                                    content: event.content,
                                    toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
                                    createdAt: new Date().toISOString(),
                                });
                                if (!store.isOpen) {
                                    store.incrementUnread();
                                }
                                break;
                            case 'error':
                                store.addMessage({
                                    id: `error-${Date.now()}`,
                                    role: 'assistant',
                                    content: `Erro: ${event.error}`,
                                    createdAt: new Date().toISOString(),
                                });
                                break;
                        }
                    }
                    catch {
                    }
                }
            }
        }
        catch (err: any) {
            if (err.name !== 'AbortError') {
                store.addMessage({
                    id: `error-${Date.now()}`,
                    role: 'assistant',
                    content: 'Erro de conexão. Tente novamente.',
                    createdAt: new Date().toISOString(),
                });
            }
        }
        finally {
            store.setStreaming(false);
        }
    }, [consultationId, store.isOpen, store.isStreaming]);
    return {
        messages: store.messages,
        isOpen: store.isOpen,
        unreadCount: store.unreadCount,
        isStreaming: store.isStreaming,
        currentToolStatus: store.currentToolStatus,
        streamingContent: store.streamingContent,
        sendMessage,
        open: store.open,
        close: store.close,
        toggle: store.toggle,
    };
}
