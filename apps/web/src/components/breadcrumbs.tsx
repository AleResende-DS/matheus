import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
interface BreadcrumbItem {
    label: string;
    href?: string;
}
interface BreadcrumbsProps {
    items: BreadcrumbItem[];
    className?: string;
}
export function Breadcrumbs({ items, className }: BreadcrumbsProps) {
    return (<nav aria-label="Breadcrumb" className={cn("flex items-center gap-2 text-sm", className)}>
      {items.map((item, index) => {
            const isLast = index === items.length - 1;
            return (<span key={`${item.label}-${index}`} className="flex items-center gap-2">
            {item.href && !isLast ? (<Link href={item.href} className="text-muted-foreground hover:text-foreground transition-colors">
                {item.label}
              </Link>) : (<span className="font-medium text-foreground">{item.label}</span>)}
            {!isLast && <ChevronRight className="h-3.5 w-3.5 text-muted-foreground"/>}
          </span>);
        })}
    </nav>);
}
