import type { NextPageContext } from "next";
type ErrorPageProps = {
    statusCode: number;
};
export default function ErrorPage({ statusCode }: ErrorPageProps) {
    return (<main className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="text-center space-y-3">
        <h1 className="text-2xl font-semibold">Algo deu errado</h1>
        <p className="text-muted-foreground">Código {statusCode}</p>
      </div>
    </main>);
}
ErrorPage.getInitialProps = ({ res, err }: NextPageContext) => {
    const statusCode = res?.statusCode ?? err?.statusCode ?? 500;
    return { statusCode };
};
