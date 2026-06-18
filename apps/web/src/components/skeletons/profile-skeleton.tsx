import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
export function ProfileSkeleton() {
    return (<div className="flex flex-col">
      <div className="flex-1 p-6 space-y-6">
        
        <div className="space-y-2">
          <Skeleton className="h-8 w-48"/>
          <Skeleton className="h-4 w-64"/>
        </div>

        
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-40"/>
            <Skeleton className="h-4 w-56 mt-2"/>
          </CardHeader>
          <CardContent className="space-y-6">
            
            <div className="flex items-center gap-4">
              <Skeleton className="h-24 w-24 rounded-full"/>
              <div className="space-y-2">
                <Skeleton className="h-4 w-48"/>
                <Skeleton className="h-10 w-32"/>
              </div>
            </div>

            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3, 4, 5, 6].map((i) => (<div key={i} className="space-y-2">
                  <Skeleton className="h-4 w-24"/>
                  <Skeleton className="h-10 w-full"/>
                </div>))}
            </div>

            
            <div className="flex justify-end pt-4 border-t">
              <Skeleton className="h-10 w-40"/>
            </div>
          </CardContent>
        </Card>

        
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-32"/>
            <Skeleton className="h-4 w-56 mt-2"/>
          </CardHeader>
          <CardContent className="space-y-6">
            
            <div className="space-y-4">
              <Skeleton className="h-5 w-40"/>
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (<div key={i} className="space-y-2">
                    <Skeleton className="h-4 w-32"/>
                    <Skeleton className="h-10 w-full"/>
                  </div>))}
              </div>
              <Skeleton className="h-10 w-36"/>
            </div>

            <div className="pt-4 border-t"/>

            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Skeleton className="h-5 w-48"/>
                  <Skeleton className="h-4 w-64"/>
                </div>
                <Skeleton className="h-10 w-28"/>
              </div>
            </div>

            <div className="pt-4 border-t"/>

            
            <div className="space-y-4">
              <Skeleton className="h-5 w-40"/>
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (<div key={i} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <Skeleton className="h-10 w-10 rounded"/>
                      <div className="space-y-1">
                        <Skeleton className="h-4 w-32"/>
                        <Skeleton className="h-3 w-48"/>
                      </div>
                    </div>
                    <Skeleton className="h-8 w-20"/>
                  </div>))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>);
}
