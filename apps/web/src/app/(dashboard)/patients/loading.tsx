import { PageContentCardBody, PageContentCardHeader, } from '@/components/layout/PageContentCard';
export default function PatientsLoading() {
    return (<>
      <PageContentCardHeader>
        <div className="animate-pulse">
          <div className="h-5 w-32 rounded bg-muted"/>
          <div className="mt-1 h-4 w-24 rounded bg-muted"/>
        </div>
        <div className="h-9 w-36 animate-pulse rounded-md bg-muted"/>
      </PageContentCardHeader>

      <PageContentCardBody>
        <div className="h-full overflow-y-auto">
          <div className="sticky top-0 z-10 border-b bg-card/95 backdrop-blur">
            <div className="mx-auto w-full max-w-[780px] px-4 py-4">
              <div className="h-10 w-full animate-pulse rounded-md bg-muted"/>
            </div>
          </div>

          <div className="mx-auto w-full max-w-[780px] px-4 py-4">
            <div className="animate-pulse rounded-lg border">
              <div className="flex gap-4 border-b bg-muted/50 px-4 py-3">
                <div className="h-4 w-32 rounded bg-muted"/>
                <div className="h-4 w-28 rounded bg-muted"/>
                <div className="h-4 w-24 rounded bg-muted"/>
                <div className="h-4 w-28 rounded bg-muted"/>
                <div className="h-4 w-20 rounded bg-muted"/>
              </div>
              {Array.from({ length: 5 }).map((_, i) => (<div key={i} className="flex gap-4 border-b px-4 py-3 last:border-b-0">
                  <div className="h-4 w-40 rounded bg-muted"/>
                  <div className="h-4 w-28 rounded bg-muted"/>
                  <div className="h-4 w-24 rounded bg-muted"/>
                  <div className="h-4 w-28 rounded bg-muted"/>
                  <div className="h-4 w-12 rounded bg-muted"/>
                </div>))}
            </div>
          </div>
        </div>
      </PageContentCardBody>
    </>);
}
