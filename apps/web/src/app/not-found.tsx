import Link from "next/link";
import { Button } from "@/components/ui/button";
export default function NotFound() {
    return (<div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="text-center space-y-4">
        <h1 className="text-2xl font-semibold">Página não encontrada</h1>
        <p className="text-muted-foreground">
          A página que você tentou acessar não existe.
        </p>
        <Button asChild>
          <Link href="/dashboard">Voltar para o Dashboard</Link>
        </Button>
      </div>
    </div>);
}
