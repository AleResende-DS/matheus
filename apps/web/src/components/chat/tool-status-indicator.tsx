interface ToolStatusIndicatorProps {
    label: string;
}
export function ToolStatusIndicator({ label }: ToolStatusIndicatorProps) {
    return (<div className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground">
      <div className="h-2 w-2 animate-pulse rounded-full bg-primary"/>
      <span>{label}</span>
    </div>);
}
