"use client";
import { cn } from "@/lib/utils";
function escapeHtml(text: string): string {
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
interface MarkdownPreviewProps {
    markdown: string;
    className?: string;
}
export function MarkdownPreview({ markdown, className }: MarkdownPreviewProps) {
    const renderMarkdown = (text: string) => {
        if (!text)
            return "";
        let html = escapeHtml(text);
        html = html.replace(/^---$/gim, "<hr class='my-4 border-t border-border' />");
        html = html.replace(/^\*\*\*$/gim, "<hr class='my-4 border-t border-border' />");
        html = html.replace(/```(.*?)\n([\s\S]*?)```/gim, "<pre class='bg-muted rounded-md p-3 overflow-x-auto my-3 text-xs font-mono'><code>$2</code></pre>");
        html = html.replace(/`(.*?)`/gim, "<code class='bg-muted px-1.5 py-0.5 rounded text-xs font-mono'>$1</code>");
        html = html.replace(/^###### (.*$)/gim, "<h6 class='text-xs font-semibold mt-2 mb-1 text-foreground'>$1</h6>");
        html = html.replace(/^##### (.*$)/gim, "<h5 class='text-xs font-semibold mt-2 mb-1 text-foreground'>$1</h5>");
        html = html.replace(/^#### (.*$)/gim, "<h4 class='text-sm font-semibold mt-3 mb-1.5 text-foreground'>$1</h4>");
        html = html.replace(/^### (.*$)/gim, "<h3 class='text-base font-semibold mt-4 mb-2 text-foreground'>$1</h3>");
        html = html.replace(/^## (.*$)/gim, "<h2 class='text-lg font-semibold mt-5 mb-3 text-foreground'>$1</h2>");
        html = html.replace(/^# (.*$)/gim, "<h1 class='text-xl font-bold mt-6 mb-4 text-foreground'>$1</h1>");
        html = html.replace(/\*\*(.*?)\*\*/gim, "<strong class='font-semibold text-foreground'>$1</strong>");
        html = html.replace(/\*(.*?)\*/gim, "<em class='italic text-muted-foreground'>$1</em>");
        html = html.replace(/(?:^\s*[\-\*]\s+.+$)+/gim, (match) => {
            const items = match.split('\n').filter(line => line.trim());
            const itemsHtml = items.map(item => {
                const content = item.replace(/^\s*[\-\*]\s+/, '');
                return `<li class='ml-4 text-muted-foreground'>${content}</li>`;
            }).join('');
            return `<ul class='list-disc list-inside my-2'>${itemsHtml}</ul>`;
        });
        html = html.replace(/^&gt; (.*$)/gim, "<blockquote class='border-l-4 border-muted-foreground/20 pl-4 italic text-muted-foreground my-2'>$1</blockquote>");
        html = html.replace(/\n\n+/gim, "</p><p class='my-2 text-muted-foreground'>");
        html = html.replace(/([^>])\n([^<])/gim, "$1<br />$2");
        if (!html.startsWith("<")) {
            html = `<p class='text-muted-foreground'>${html}</p>`;
        }
        return html;
    };
    return (<div className={cn("prose prose-sm max-w-none", "text-sm leading-relaxed", className)} dangerouslySetInnerHTML={{ __html: renderMarkdown(markdown) }}/>);
}
