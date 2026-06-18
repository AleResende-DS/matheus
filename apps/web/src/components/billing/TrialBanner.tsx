'use client';
import { X, AlertTriangle, Clock, CreditCard } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { pushDataLayer } from '@/lib/analytics/gtm';
import { useBillingSafe } from '@/contexts/billing-context';
interface TrialBannerProps {
    onUpgradeClick?: () => void;
}
export function TrialBanner({ onUpgradeClick }: TrialBannerProps) {
    const { status, isLoading, showCheckoutModal } = useBillingSafe();
    const [dismissed, setDismissed] = useState(false);
    if (isLoading || dismissed || !status) {
        return null;
    }
    if (status.plan.status === 'COMPLIMENTARY') {
        return null;
    }
    if (status.plan.status === 'ACTIVE' && status.trial.phase === 'NONE') {
        return null;
    }
    const { trial, plan } = status;
    let bannerType: 'warning' | 'info' | 'danger' = 'info';
    let message = '';
    let icon = <Clock className="h-4 w-4"/>;
    if (plan.status === 'PAST_DUE') {
        bannerType = 'danger';
        message = 'Seu pagamento falhou. Atualize seu método de pagamento para continuar usando o sistema.';
        icon = <AlertTriangle className="h-4 w-4"/>;
    }
    else if (plan.status === 'CANCELLED') {
        bannerType = 'danger';
        message = 'Sua assinatura foi cancelada. O sistema está em modo somente leitura.';
        icon = <AlertTriangle className="h-4 w-4"/>;
    }
    else if (plan.status === 'INACTIVE') {
        bannerType = 'danger';
        message = 'Sua assinatura está inativa. Atualize seus dados de cobrança para continuar.';
        icon = <AlertTriangle className="h-4 w-4"/>;
    }
    else if (trial.phase === 'PHASE_1') {
        const remaining = trial.consultationsLimit - trial.consultationsUsed;
        if (trial.isBlocked) {
            bannerType = 'danger';
            message = 'Limite de consultas atingido. Faça upgrade para continuar.';
            icon = <AlertTriangle className="h-4 w-4"/>;
        }
        else if (trial.showWarning) {
            bannerType = 'warning';
            message = `Trial gratuito • ${remaining} consultas restantes`;
            icon = <AlertTriangle className="h-4 w-4"/>;
        }
        else {
            message = `Trial gratuito • ${trial.consultationsUsed}/${trial.consultationsLimit} consultas usadas`;
        }
    }
    if (!message) {
        return null;
    }
    const bgColors = {
        info: 'bg-blue-50 border-blue-200 text-blue-800',
        warning: 'bg-amber-50 border-amber-200 text-amber-800',
        danger: 'bg-red-50 border-red-200 text-red-800',
    };
    const buttonColors = {
        info: 'bg-blue-600 hover:bg-blue-700 text-white',
        warning: 'bg-amber-600 hover:bg-amber-700 text-white',
        danger: 'bg-red-600 hover:bg-red-700 text-white',
    };
    const handleUpgrade = async () => {
        if (onUpgradeClick) {
            onUpgradeClick();
            return;
        }
        if (plan.status === 'PAST_DUE' || plan.status === 'CANCELLED' || plan.status === 'INACTIVE') {
            try {
                const { url } = await api.createPortalSession({
                    returnUrl: window.location.href,
                });
                if (url) {
                    window.location.href = url;
                }
            }
            catch (error) {
                console.error('Failed to create portal session:', error);
            }
            return;
        }
        if (trial.phase === 'PHASE_1') {
            showCheckoutModal();
            return;
        }
        try {
            const { url, sessionId } = await api.createCheckoutSession({
                returnUrl: window.location.href,
                interval: 'MONTHLY',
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
    };
    return (<div className={`border-b px-4 py-2 ${bgColors[bannerType]}`}>
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2">
          {icon}
          <span className="text-sm font-medium">{message}</span>
        </div>

        <div className="flex items-center gap-2">
          <Button size="sm" className={`h-7 text-xs ${buttonColors[bannerType]}`} onClick={handleUpgrade}>
            <CreditCard className="h-3 w-3 mr-1"/>
            Fazer Upgrade
          </Button>

          {bannerType === 'info' && (<button onClick={() => setDismissed(true)} className="p-1 rounded hover:bg-black/5">
              <X className="h-4 w-4"/>
            </button>)}
        </div>
      </div>
    </div>);
}
