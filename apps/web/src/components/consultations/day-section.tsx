import type { ReactNode } from "react";
export function DaySection({ label, children }: {
    label: string;
    children: ReactNode;
}) {
    return (<section className="space-y-2">
      <div className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
      <div className="flex flex-col gap-2">{children}</div>
    </section>);
}
