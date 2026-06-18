import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
export function SettingsSkeleton() {
    return (<div className="flex flex-col">
      <div className="flex-1 p-6 space-y-6">
        
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {[1, 2, 3, 4, 5, 6].map((i) => (<Skeleton key={i} className="h-10 w-28 flex-shrink-0"/>))}
        </div>

        
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48"/>
            <Skeleton className="h-4 w-64 mt-2"/>
          </CardHeader>
          <CardContent className="space-y-6">
            
            {[1, 2, 3, 4].map((i) => (<div key={i} className="space-y-2">
                <Skeleton className="h-4 w-32"/>
                <Skeleton className="h-10 w-full"/>
              </div>))}

            <div className="pt-4 border-t">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[1, 2, 3, 4].map((i) => (<div key={i} className="space-y-2">
                    <Skeleton className="h-4 w-24"/>
                    <Skeleton className="h-10 w-full"/>
                  </div>))}
              </div>
            </div>

            
            <div className="flex justify-end pt-4 border-t">
              <Skeleton className="h-10 w-40"/>
            </div>
          </CardContent>
        </Card>

        
        {[1, 2].map((i) => (<Card key={i}>
            <CardHeader>
              <Skeleton className="h-6 w-40"/>
              <Skeleton className="h-4 w-56 mt-2"/>
            </CardHeader>
            <CardContent className="space-y-4">
              {[1, 2, 3].map((j) => (<div key={j} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-10 w-10 rounded-full"/>
                    <div className="space-y-1">
                      <Skeleton className="h-4 w-32"/>
                      <Skeleton className="h-3 w-48"/>
                    </div>
                  </div>
                  <Skeleton className="h-9 w-20"/>
                </div>))}
            </CardContent>
          </Card>))}
      </div>
    </div>);
}
