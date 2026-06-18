import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
export function ConsultationsSkeleton() {
    return (<div className="flex flex-col h-full">
      
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-48"/>
          <Skeleton className="h-4 w-64"/>
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-10 w-32"/>
          <Skeleton className="h-10 w-32"/>
        </div>
      </div>

      
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 mb-6">
        <Skeleton className="h-10 flex-1 max-w-md"/>
        <div className="flex items-center gap-2">
          <Skeleton className="h-10 w-32"/>
          <Skeleton className="h-10 w-28"/>
          <Skeleton className="h-10 w-10"/>
        </div>
      </div>

      
      <div className="space-y-6">
        {[1, 2, 3].map((day) => (<div key={day} className="space-y-3">
            
            <div className="flex items-center gap-3">
              <Skeleton className="h-6 w-40"/>
              <Skeleton className="h-px flex-1"/>
            </div>

            
            <div className="grid gap-3">
              {[1, 2, 3, 4].map((i) => (<Card key={i} className="hover:border-primary/50 transition-colors cursor-pointer">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-4">
                      
                      <div className="flex flex-col items-center gap-1 min-w-[60px]">
                        <Skeleton className="h-5 w-12"/>
                        <Skeleton className="h-3 w-10"/>
                      </div>

                      
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center justify-between">
                          <Skeleton className="h-5 w-48"/>
                          <Skeleton className="h-6 w-20"/>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-2">
                            <Skeleton className="h-4 w-4 rounded"/>
                            <Skeleton className="h-4 w-32"/>
                          </div>
                          <div className="flex items-center gap-2">
                            <Skeleton className="h-4 w-4 rounded"/>
                            <Skeleton className="h-4 w-24"/>
                          </div>
                        </div>
                      </div>

                      
                      <Skeleton className="h-8 w-8"/>
                    </div>
                  </CardContent>
                </Card>))}
            </div>
          </div>))}
      </div>

      
      <div className="flex items-center justify-between mt-6 pt-4 border-t">
        <Skeleton className="h-4 w-32"/>
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-9"/>
          <Skeleton className="h-9 w-9"/>
          <Skeleton className="h-9 w-9"/>
          <Skeleton className="h-9 w-9"/>
        </div>
      </div>
    </div>);
}
