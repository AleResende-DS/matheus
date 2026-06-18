import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
export function DashboardSkeleton() {
    return (<div className="space-y-6">
      
      <div className="space-y-1.5">
        <Skeleton className="h-8 w-56"/>
        <Skeleton className="h-4 w-48"/>
      </div>

      
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[1, 2, 3].map((i) => (<Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between pb-1 pt-4 px-4">
              <Skeleton className="h-3 w-20"/>
              <Skeleton className="h-3.5 w-3.5 rounded"/>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <Skeleton className="h-7 w-12 mb-1"/>
              <Skeleton className="h-3 w-24"/>
            </CardContent>
          </Card>))}
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-1 pt-4 px-4">
            <Skeleton className="h-3 w-28"/>
            <Skeleton className="h-3.5 w-3.5 rounded"/>
          </CardHeader>
          <CardContent className="px-4 pb-3">
            <div className="flex items-baseline gap-2 mb-1">
              <Skeleton className="h-7 w-16"/>
              <Skeleton className="h-4 w-10"/>
            </div>
            <Skeleton className="h-3 w-28 mb-2.5"/>
            <Skeleton className="h-3 w-36"/>
          </CardContent>
        </Card>
      </div>

      
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((i) => (<Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between pb-2 pt-4 px-4">
              <Skeleton className="h-3 w-28"/>
              <Skeleton className="h-3.5 w-3.5 rounded"/>
            </CardHeader>
            <CardContent className="px-4 pb-4 space-y-2">
              <div className="flex items-baseline gap-1.5">
                <Skeleton className="h-7 w-16"/>
                <Skeleton className="h-3 w-20"/>
              </div>
              <Skeleton className="h-1.5 w-full rounded-full"/>
              <Skeleton className="h-3 w-32"/>
            </CardContent>
          </Card>))}
      </div>

      
      <div className="grid gap-4 lg:grid-cols-3">
        
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between py-4 px-5">
            <Skeleton className="h-4 w-36"/>
            <Skeleton className="h-7 w-20"/>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y">
              {[1, 2, 3, 4, 5].map((i) => (<div key={i} className="flex items-center justify-between px-5 py-3">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-8 w-8 rounded-full"/>
                    <div className="space-y-1">
                      <Skeleton className="h-3.5 w-28"/>
                      <Skeleton className="h-3 w-12"/>
                    </div>
                  </div>
                  <Skeleton className="h-4 w-8"/>
                </div>))}
            </div>
          </CardContent>
        </Card>

        
        <Card>
          <CardHeader className="py-4 px-5">
            <Skeleton className="h-4 w-28"/>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            {[1, 2, 3, 4].map((i) => (<div key={i} className="flex items-center justify-between py-2.5 border-b last:border-0">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-3.5 w-3.5 rounded"/>
                  <Skeleton className="h-3.5 w-28"/>
                </div>
                <Skeleton className="h-4 w-10"/>
              </div>))}
          </CardContent>
        </Card>
      </div>
    </div>);
}
