import ReactMarkdown from 'react-markdown';
import { cn } from '@/lib/utils';
import type { ChatMessage as ChatMessageType } from '@/stores/chat-store';
interface ChatMessageProps {
    message: ChatMessageType;
}
export function ChatMessage({ message }: ChatMessageProps) {
    const isUser = message.role === 'user';
    return (<div className={cn('flex', isUser ? 'justify-end' : 'justify-start')}>
      <div className={cn('max-w-[85%] rounded-lg px-3 py-2 text-sm', isUser
            ? 'bg-primary text-primary-foreground'
            : 'bg-muted text-foreground')}>
        {isUser ? (<p>{message.content}</p>) : (<div className="prose prose-sm dark:prose-invert max-w-none">
            <ReactMarkdown>{message.content}</ReactMarkdown>
          </div>)}
      </div>
    </div>);
}
