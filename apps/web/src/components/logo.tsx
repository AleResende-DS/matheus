import { cn } from "@/lib/utils";
import Image from "next/image";
interface LogoProps {
    className?: string;
    size?: "sm" | "md" | "lg" | "xl";
    showText?: boolean;
}
const sizeMap = {
    sm: { icon: 24, text: "text-lg" },
    md: { icon: 32, text: "text-xl" },
    lg: { icon: 40, text: "text-2xl" },
    xl: { icon: 48, text: "text-3xl" },
};
export function Logo({ className, size = "md", showText = true }: LogoProps) {
    const { icon, text } = sizeMap[size];
    return (<div className={cn("flex items-center gap-2", className)}>
      <div className="relative">
        
        <Image src="/icon-light.svg" alt="YourBrand" width={icon} height={icon} className="dark:hidden" priority/>
        
        <Image src="/icon-dark.svg" alt="YourBrand" width={icon} height={icon} className="hidden dark:block" priority/>
      </div>
      {showText && (<span className={cn(text, "font-bold tracking-tight text-foreground")}>
          Your<span className="text-primary">Brand</span>
        </span>)}
    </div>);
}
