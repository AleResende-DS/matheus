'use client';
import { useState, KeyboardEvent } from 'react';
import { X } from 'lucide-react';
interface TagInputProps {
    value: string[];
    onChange: (tags: string[]) => void;
    placeholder?: string;
}
export function TagInput({ value, onChange, placeholder }: TagInputProps) {
    const [input, setInput] = useState('');
    const addTag = (tag: string) => {
        const trimmed = tag.trim();
        if (trimmed && !value.includes(trimmed)) {
            onChange([...value, trimmed]);
        }
        setInput('');
    };
    const removeTag = (index: number) => {
        onChange(value.filter((_, i) => i !== index));
    };
    const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            addTag(input);
        }
        if (e.key === 'Backspace' && input === '' && value.length > 0) {
            removeTag(value.length - 1);
        }
    };
    return (<div className="flex flex-wrap items-center gap-1 rounded-md border border-input bg-background px-2 py-1 focus-within:ring-1 focus-within:ring-ring min-h-[36px]">
      {value.map((tag, i) => (<span key={i} className="inline-flex items-center gap-0.5 rounded-full bg-secondary px-2 py-0.5 text-xs">
          {tag}
          <button type="button" onClick={() => removeTag(i)} className="rounded-full p-0.5 text-destructive/60 hover:text-destructive hover:bg-destructive/10 transition-colors">
            <X className="h-2.5 w-2.5"/>
          </button>
        </span>))}
      <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={handleKeyDown} onBlur={() => input && addTag(input)} placeholder={value.length === 0 ? placeholder : ''} className="min-w-[100px] flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground h-6"/>
    </div>);
}
