import { create } from 'zustand';
export interface ChatMessage {
    id: string;
    role: 'user' | 'assistant' | 'tool';
    content: string;
    toolCalls?: Array<{
        tool: string;
        label: string;
    }>;
    createdAt: string;
}
interface ChatState {
    isOpen: boolean;
    messages: ChatMessage[];
    unreadCount: number;
    isStreaming: boolean;
    currentToolStatus: string | null;
    streamingContent: string;
    open: () => void;
    close: () => void;
    toggle: () => void;
    setMessages: (messages: ChatMessage[]) => void;
    addMessage: (message: ChatMessage) => void;
    incrementUnread: () => void;
    clearUnread: () => void;
    setStreaming: (streaming: boolean) => void;
    setToolStatus: (status: string | null) => void;
    setStreamingContent: (content: string) => void;
    appendStreamingContent: (chunk: string) => void;
    reset: () => void;
}
export const useChatStore = create<ChatState>((set) => ({
    isOpen: false,
    messages: [],
    unreadCount: 0,
    isStreaming: false,
    currentToolStatus: null,
    streamingContent: '',
    open: () => set({ isOpen: true, unreadCount: 0 }),
    close: () => set({ isOpen: false }),
    toggle: () => set((state) => ({
        isOpen: !state.isOpen,
        unreadCount: state.isOpen ? state.unreadCount : 0,
    })),
    setMessages: (messages) => set({ messages }),
    addMessage: (message) => set((state) => ({ messages: [...state.messages, message] })),
    incrementUnread: () => set((state) => ({
        unreadCount: state.isOpen ? 0 : state.unreadCount + 1,
    })),
    clearUnread: () => set({ unreadCount: 0 }),
    setStreaming: (isStreaming) => set({ isStreaming, ...(isStreaming ? {} : { currentToolStatus: null, streamingContent: '' }) }),
    setToolStatus: (currentToolStatus) => set({ currentToolStatus }),
    setStreamingContent: (streamingContent) => set({ streamingContent }),
    appendStreamingContent: (chunk) => set((state) => ({
        streamingContent: state.streamingContent + chunk,
    })),
    reset: () => set({
        messages: [],
        unreadCount: 0,
        isStreaming: false,
        currentToolStatus: null,
        streamingContent: '',
    }),
}));
