import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
export function ConsultationDetailSkeleton() {
    return (<div className="flex flex-col h-full">
      
      <div className="flex items-center justify-between mb-6 pb-4 border-b">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10"/>
          <div className="space-y-2">
            <Skeleton className="h-6 w-48"/>
            <Skeleton className="h-4 w-64"/>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-28"/>
          <Skeleton className="h-9 w-9"/>
        </div>
      </div>

      
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            <Skeleton className="h-16 w-16 rounded-full"/>
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-40"/>
              <div className="flex items-center gap-4">
                <Skeleton className="h-4 w-24"/>
                <Skeleton className="h-4 w-32"/>
                <Skeleton className="h-4 w-28"/>
              </div>
            </div>
            <Skeleton className="h-9 w-32"/>
          </div>
        </CardContent>
      </Card>

      
      <div className="flex items-center gap-2 mb-6 border-b">
        {[1, 2, 3, 4].map((i) => (<Skeleton key={i} className="h-10 w-24"/>))}
      </div>

      
      <div className="flex-1 space-y-6">
        
        {['Subjetivo', 'Objetivo', 'Avaliação', 'Plano'].map((section, i) => (<Card key={i}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <Skeleton className="h-6 w-32"/>
                <Skeleton className="h-9 w-28"/>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <Skeleton className="h-4 w-full"/>
              <Skeleton className="h-4 w-full"/>
              <Skeleton className="h-4 w-3/4"/>
            </CardContent>
          </Card>))}

        
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <Skeleton className="h-6 w-40"/>
              <Skeleton className="h-9 w-36"/>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 md:grid-cols-2">
              {[1, 2, 3, 4].map((i) => (<div key={i} className="flex items-center gap-3 p-3 border rounded-lg">
                  <Skeleton className="h-10 w-10 rounded"/>
                  <div className="flex-1 space-y-1">
                    <Skeleton className="h-4 w-32"/>
                    <Skeleton className="h-3 w-24"/>
                  </div>
                  <Skeleton className="h-8 w-8"/>
                </div>))}
            </div>
          </CardContent>
        </Card>
      </div>

      
      <div className="flex items-center justify-end gap-2 mt-6 pt-4 border-t">
        <Skeleton className="h-10 w-28"/>
        <Skeleton className="h-10 w-32"/>
      </div>
    </div>);
}
