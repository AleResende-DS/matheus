export function TypingIndicator() {
    return (<div className="flex justify-start">
      <div className="flex items-center gap-1 rounded-lg bg-muted px-4 py-3">
        <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/60" style={{ animation: 'typing 1.4s ease-in-out infinite' }}/>
        <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/60" style={{ animation: 'typing 1.4s ease-in-out 0.2s infinite' }}/>
        <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/60" style={{ animation: 'typing 1.4s ease-in-out 0.4s infinite' }}/>
      </div>
    </div>);
}
