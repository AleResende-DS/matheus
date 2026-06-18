export default function NotFoundPage() {
    return (<main className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="text-center space-y-3">
        <h1 className="text-2xl font-semibold">Página não encontrada</h1>
        <p className="text-muted-foreground">
          A página que você tentou acessar não existe.
        </p>
      </div>
    </main>);
}
