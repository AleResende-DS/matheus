'use client';
import { useState } from 'react';
import { CreditCard, Check, Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { api, BillingInterval } from '@/lib/api';
import { cn } from '@/lib/utils';
import { pushDataLayer } from '@/lib/analytics/gtm';
interface CheckoutModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    trialEligible?: boolean;
    priceMonthly?: number;
    priceYearly?: number;
}
function formatPrice(cents: number): string {
    return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL',
    }).format(cents / 100);
}
export function CheckoutModal({ open, onOpenChange, trialEligible = false, priceMonthly = 22900, priceYearly = 19900, }: CheckoutModalProps) {
    const [interval, setInterval] = useState<BillingInterval>('MONTHLY');
    const [loading, setLoading] = useState(false);
    const priceCents = interval === 'MONTHLY' ? priceMonthly : priceYearly;
    const annualTotalCents = priceYearly * 12;
    const annualSavingsCents = interval === 'YEARLY' ? (priceMonthly - priceYearly) * 12 : 0;
    const discountPercent = Math.round(((priceMonthly - priceYearly) / priceMonthly) * 100);
    const handleCheckout = async () => {
        setLoading(true);
        try {
            const { url, sessionId } = await api.createCheckoutSession({
                returnUrl: window.location.href,
                interval,
            });
            if (url || sessionId) {
                pushDataLayer('InitiateCheckout', {
                    currency: 'BRL',
                    ...(sessionId ? { session_id: sessionId, event_id: sessionId } : {}),
                });
            }
            if (url) {
                window.location.href = url;
            }
        }
        catch (error) {
            console.error('Failed to create checkout session:', error);
        }
        finally {
            setLoading(false);
        }
    };
    return (<Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="text-xl">Assine o YourBrand</DialogTitle>
          <DialogDescription>
            Continue usando o YourBrand com acesso ilimitado. Cancele a qualquer momento.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          
          <div className="flex justify-center">
            <div className="inline-flex items-center bg-muted p-1 rounded-lg">
              <button onClick={() => setInterval('MONTHLY')} className={cn('px-4 py-2 text-sm font-medium rounded-md transition-colors', interval === 'MONTHLY'
            ? 'bg-background shadow-sm'
            : 'text-muted-foreground hover:text-foreground')}>
                Mensal
              </button>
              <button onClick={() => setInterval('YEARLY')} className={cn('px-4 py-2 text-sm font-medium rounded-md transition-colors relative', interval === 'YEARLY'
            ? 'bg-background shadow-sm'
            : 'text-muted-foreground hover:text-foreground')}>
                Anual
                <span className="absolute -top-2 -right-2 bg-green-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">
                  -{discountPercent}%
                </span>
              </button>
            </div>
          </div>

          
          <div className="border rounded-lg p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold">YourBrand</h3>
                <p className="text-sm text-muted-foreground">Plano {interval === 'MONTHLY' ? 'Mensal' : 'Anual'}</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold">{formatPrice(priceCents)}</p>
                <p className="text-xs text-muted-foreground">/mês</p>
              </div>
            </div>

            {interval === 'YEARLY' && (<div className="border-t pt-3 space-y-1">
                <div className="flex justify-between text-sm font-semibold">
                  <span>Total anual</span>
                  <span>{formatPrice(annualTotalCents)}/ano</span>
                </div>
                {annualSavingsCents > 0 && (<p className="text-sm text-green-600 text-center">
                    Economia de {formatPrice(annualSavingsCents)} por ano
                  </p>)}
              </div>)}
          </div>

          
          <div className="space-y-2">
            <p className="text-sm font-medium">Incluso no plano:</p>
            <ul className="space-y-1">
              {[
            'Consultas ilimitadas',
            'Transcrição por IA',
            'Documentos com IA',
            'Suporte prioritário',
            ...(trialEligible ? ['7 dias de trial gratuito'] : []),
        ].map((feature) => (<li key={feature} className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Check className="h-4 w-4 text-green-500"/>
                  {feature}
                </li>))}
            </ul>
          </div>

          
          <Button className="w-full" size="lg" onClick={handleCheckout} disabled={loading}>
            {loading ? (<Loader2 className="h-4 w-4 mr-2 animate-spin"/>) : (<CreditCard className="h-4 w-4 mr-2"/>)}
            {trialEligible ? 'Iniciar Trial de 7 dias' : 'Assinar agora'}
          </Button>

          {trialEligible && (<p className="text-xs text-center text-muted-foreground">
              Você não será cobrado durante o período de trial.
            </p>)}
        </div>
      </DialogContent>
    </Dialog>);
}
