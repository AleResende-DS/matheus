import { cn } from "@/lib/utils";
interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
    variant?: 'text' | 'circular' | 'rectangular' | 'card';
}
function Skeleton({ className, variant = 'rectangular', ...props }: SkeletonProps) {
    return (<div className={cn("animate-pulse bg-muted/50 rounded-md", variant === 'text' && "h-4 w-full", variant === 'circular' && "rounded-full", variant === 'card' && "rounded-lg", className)} {...props}/>);
}
export { Skeleton };
