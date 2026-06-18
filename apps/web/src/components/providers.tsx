'use client';
import { ReactNode, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/contexts/auth-context';
import { BillingProvider } from '@/contexts/billing-context';
import { ThemeProvider } from '@/contexts/theme-context';
import { UIScaleProvider } from '@/contexts/ui-scale-context';
import { Toaster } from '@/components/ui/toaster';
import { GtmProvider } from '@/components/analytics/GtmProvider';
export function Providers({ children }: {
    children: ReactNode;
}) {
    const [queryClient] = useState(() => new QueryClient({
        defaultOptions: {
            queries: {
                staleTime: 30000,
                retry: 1,
                refetchOnWindowFocus: true,
            },
        },
    }));
    return (<QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <UIScaleProvider>
          <AuthProvider>
            <BillingProvider>
              <GtmProvider>
                {children}
                <Toaster richColors position="top-right"/>
              </GtmProvider>
            </BillingProvider>
          </AuthProvider>
        </UIScaleProvider>
      </ThemeProvider>
    </QueryClientProvider>);
}
