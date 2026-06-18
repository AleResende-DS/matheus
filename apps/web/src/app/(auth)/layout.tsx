import { AuroraBackground } from "@/components/ui/shadcn-io/aurora-background";
export default function AuthLayout({ children, }: {
    children: React.ReactNode;
}) {
    return (<AuroraBackground>
      {children}
    </AuroraBackground>);
}
