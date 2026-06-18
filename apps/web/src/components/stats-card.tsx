import { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
interface StatsCardProps {
    title: string;
    value: string | number;
    subtitle?: string;
    icon: LucideIcon;
    trend?: {
        value: number;
        isPositive: boolean;
    };
    variant?: "default" | "primary" | "success" | "warning";
}
const variantStyles = {
    default: {
        icon: "bg-muted text-muted-foreground",
        value: "text-foreground",
    },
    primary: {
        icon: "bg-primary/10 text-primary",
        value: "text-primary",
    },
    success: {
        icon: "bg-success/10 text-success",
        value: "text-success",
    },
    warning: {
        icon: "bg-warning/10 text-warning",
        value: "text-warning",
    },
};
export function StatsCard({ title, value, subtitle, icon: Icon, trend, variant = "default", }: StatsCardProps) {
    const styles = variantStyles[variant];
    return (<Card className="card-hover">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <div className="flex items-baseline gap-2">
              <p className={cn("text-3xl font-bold tracking-tight", styles.value)}>
                {value}
              </p>
              {trend && (<span className={cn("text-sm font-medium", trend.isPositive ? "text-success" : "text-destructive")}>
                  {trend.isPositive ? "+" : ""}
                  {trend.value}%
                </span>)}
            </div>
            {subtitle && (<p className="text-sm text-muted-foreground">{subtitle}</p>)}
          </div>
          <div className={cn("flex h-12 w-12 items-center justify-center rounded-xl", styles.icon)}>
            <Icon className="h-6 w-6"/>
          </div>
        </div>
      </CardContent>
    </Card>);
}
