import { cn } from "@/lib/utils";
type TranscriptionTextProps = {
    text?: string | null;
    className?: string;
    placeholder?: string;
};
function formatLine(line: string) {
    if (line.length === 0)
        return "\u00A0";
    const match = line.match(/^(\s*)(\[[^\]]+\])(.*)$/);
    if (!match)
        return line;
    const [, leading, speaker, rest] = match;
    return (<>
      {leading}
      <span className="font-semibold text-foreground">{speaker}</span>
      {rest}
    </>);
}
export function TranscriptionText({ text, className, placeholder = "—", }: TranscriptionTextProps) {
    const normalized = typeof text === "string" ? text.replace(/\r\n/g, "\n") : "";
    const hasContent = normalized.trim().length > 0;
    if (!hasContent) {
        return (<div role="textbox" aria-readonly="true" tabIndex={0} className={cn("rounded-md border border-input bg-background px-3 py-2 text-[13px] leading-5 text-muted-foreground transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30", className)}>
        {placeholder}
      </div>);
    }
    const displayText = normalized.replace(/^\n+/, "").replace(/\n+$/, "");
    const paragraphs = displayText.split(/\n{2,}/);
    return (<div role="textbox" aria-readonly="true" tabIndex={0} className={cn("rounded-md border border-input bg-background px-3 py-2 text-[13px] leading-5 text-foreground/90 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30", className)}>
      {paragraphs.map((paragraph, paragraphIndex) => {
            const lines = paragraph.split("\n");
            return (<div key={`${paragraphIndex}-${lines.length}`} className={paragraphIndex > 0 ? "mt-5" : undefined}>
            {lines.map((line, lineIndex) => (<div key={`${paragraphIndex}-${lineIndex}`} className={cn("whitespace-pre-wrap break-words", lineIndex > 0 ? "mt-2" : undefined)}>
                {formatLine(line)}
              </div>))}
          </div>);
        })}
    </div>);
}
