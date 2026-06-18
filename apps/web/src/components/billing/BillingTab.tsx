'use client';
import { useEffect, useState } from 'react';
import { CreditCard, AlertTriangle, CheckCircle, XCircle, Clock, Loader2, ExternalLink, } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, } from '@/components/ui/dialog';
import { api, BillingInterval, BillingStatusResponse, PlanStatus, TrialPhase } from '@/lib/api';
import { toast } from 'sonner';
import { CheckoutModal } from './CheckoutModal';
const STATUS_CONFIG: Record<PlanStatus, {
    label: string;
    variant: 'default' | 'success' | 'destructive' | 'warning' | 'secondary';
}> = {
    TRIAL: { label: 'Trial', variant: 'secondary' },
    ACTIVE: { label: 'Ativo', variant: 'success' },
    PAST_DUE: { label: 'Pagamento Pendente', variant: 'destructive' },
    CANCELLED: { label: 'Cancelado', variant: 'destructive' },
    INACTIVE: { label: 'Inativo', variant: 'secondary' },
    COMPLIMENTARY: { label: 'Cortesia', variant: 'success' },
};
const PHASE_LABELS: Record<TrialPhase, string> = {
    PHASE_1: 'Trial Gratuito (5 consultas)',
    PHASE_2: 'Período de Teste (7 dias)',
    NONE: 'Assinatura Ativa',
};
const INTERVAL_LABELS: Record<BillingInterval, string> = {
    MONTHLY: 'Mensal',
    YEARLY: 'Anual',
};
function formatPrice(cents: number): string {
    return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL',
    }).format(cents / 100);
}
function formatDate(dateStr: string | null): string {
    if (!dateStr)
        return '-';
    return new Date(dateStr).toLocaleDateString('pt-BR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });
}
export function BillingTab() {
    const [status, setStatus] = useState<BillingStatusResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [portalLoading, setPortalLoading] = useState(false);
    const [showCheckoutModal, setShowCheckoutModal] = useState(false);
    const [intervalLoading, setIntervalLoading] = useState(false);
    const [intervalModalOpen, setIntervalModalOpen] = useState(false);
    const [intervalTarget, setIntervalTarget] = useState<BillingInterval | null>(null);
    useEffect(() => {
        loadBillingStatus();
    }, []);
    const loadBillingStatus = async () => {
        try {
            const data = await api.getBillingStatus();
            setStatus(data);
        }
        catch (error) {
            console.error('Failed to load billing status:', error);
            toast.error('Erro ao carregar informações de faturamento');
        }
        finally {
            setLoading(false);
        }
    };
    const handleUpgrade = () => {
        setShowCheckoutModal(true);
    };
    const handleManageSubscription = async () => {
        setPortalLoading(true);
        try {
            const { url } = await api.createPortalSession({
                returnUrl: window.location.href,
            });
            if (url) {
                window.location.href = url;
            }
        }
        catch (error) {
            console.error('Failed to open portal:', error);
            toast.error('Erro ao abrir portal de faturamento');
        }
        finally {
            setPortalLoading(false);
        }
    };
    if (loading) {
        return (<Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground"/>
        </CardContent>
      </Card>);
    }
    if (!status) {
        return (<Card>
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <AlertTriangle className="h-12 w-12 text-amber-500 mb-4"/>
          <p className="text-lg font-medium">Erro ao carregar informações</p>
          <p className="text-muted-foreground mb-4">Não foi possível carregar as informações de faturamento</p>
          <Button onClick={loadBillingStatus}>Tentar novamente</Button>
        </CardContent>
      </Card>);
    }
    const { trial, plan, billing } = status;
    const statusConfig = STATUS_CONFIG[plan.status];
    const isTrialing = trial.phase !== 'NONE';
    const isComplimentary = plan.status === 'COMPLIMENTARY';
    const hasActiveSubscription = plan.status === 'ACTIVE' || plan.status === 'TRIAL';
    const canManageSubscription = !isComplimentary &&
        trial.phase !== 'PHASE_1' &&
        (hasActiveSubscription ||
            plan.status === 'PAST_DUE' ||
            plan.status === 'CANCELLED' ||
            plan.status === 'INACTIVE');
    const isTrialEligible = trial.phase === 'PHASE_1' && !isComplimentary;
    const pendingIntervalChange = status.pendingIntervalChange ?? null;
    const currentInterval = plan.interval ?? 'MONTHLY';
    const canChangeInterval = hasActiveSubscription && !!plan.interval && !pendingIntervalChange;
    const currentPriceEntry = status.prices.find((p) => p.interval === currentInterval);
    const targetPriceEntry = intervalTarget
        ? status.prices.find((p) => p.interval === intervalTarget)
        : null;
    const currentTotal = currentPriceEntry?.price ?? 0;
    const targetTotal = targetPriceEntry?.price ?? 0;
    const openIntervalModal = (nextInterval: BillingInterval) => {
        if (!canChangeInterval || nextInterval === currentInterval)
            return;
        setIntervalTarget(nextInterval);
        setIntervalModalOpen(true);
    };
    const handleIntervalModalOpenChange = (open: boolean) => {
        setIntervalModalOpen(open);
        if (!open) {
            setIntervalTarget(null);
        }
    };
    const handleConfirmIntervalChange = async () => {
        if (!intervalTarget)
            return;
        setIntervalLoading(true);
        try {
            const result = await api.changeBillingInterval({ interval: intervalTarget });
            await loadBillingStatus();
            if (result.scheduled) {
                toast.success('Mudança de intervalo agendada para o próximo ciclo');
            }
            else {
                toast.success('Intervalo atualizado com sucesso');
            }
            setIntervalModalOpen(false);
            setIntervalTarget(null);
        }
        catch (error) {
            console.error('Failed to change interval:', error);
            toast.error('Erro ao atualizar intervalo');
        }
        finally {
            setIntervalLoading(false);
        }
    };
    return (<>
      <div className="space-y-6">
        
        <Card>
          <CardHeader>
            <CardTitle>Plano Atual</CardTitle>
            <CardDescription>Informações sobre sua assinatura</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            
            <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/50">
              <div>
                <h3 className="text-lg font-semibold">YourBrand</h3>
                <p className="text-sm text-muted-foreground">
                  {PHASE_LABELS[trial.phase]}
                </p>
              </div>
              <Badge variant={statusConfig.variant as any}>{statusConfig.label}</Badge>
            </div>

            
            {trial.phase === 'PHASE_1' && (<div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Consultas utilizadas</span>
                  <span className="font-medium">
                    {trial.consultationsUsed} / {trial.consultationsLimit}
                  </span>
                </div>
                <Progress value={(trial.consultationsUsed / trial.consultationsLimit) * 100} className="h-2"/>
                {trial.showWarning && (<p className="text-sm text-amber-600 flex items-center gap-1">
                    <AlertTriangle className="h-4 w-4"/>
                    Restam apenas {trial.consultationsLimit - trial.consultationsUsed} consultas gratuitas
                  </p>)}
              </div>)}

            
            {trial.phase === 'PHASE_2' && trial.daysRemainingPhase2 !== null && (<div className="flex items-center gap-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <Clock className="h-5 w-5 text-blue-600"/>
                <div>
                  <p className="font-medium text-blue-900">
                    {trial.daysRemainingPhase2} dias restantes no trial
                  </p>
                  <p className="text-sm text-blue-700">
                    Você não será cobrado até o fim do período de trial
                  </p>
                </div>
              </div>)}

            
            {trial.isBlocked && (<div className="flex items-center gap-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                <XCircle className="h-5 w-5 text-red-600"/>
                <div>
                  <p className="font-medium text-red-900">Limite de consultas atingido</p>
                  <p className="text-sm text-red-700">
                    Faça upgrade para continuar criando consultas
                  </p>
                </div>
              </div>)}

            
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 border rounded-lg text-center">
                <CheckCircle className="h-5 w-5 mx-auto mb-2 text-muted-foreground"/>
                <p className="text-2xl font-bold">{trial.phase === 'PHASE_1' ? trial.consultationsLimit - trial.consultationsUsed : '∞'}</p>
                <p className="text-sm text-muted-foreground">Consultas restantes</p>
              </div>
              <div className="p-4 border rounded-lg text-center">
                <CreditCard className="h-5 w-5 mx-auto mb-2 text-muted-foreground"/>
                <p className="text-2xl font-bold">
                  {billing.estimatedAmount > 0 ? formatPrice(billing.estimatedAmount) : '-'}
                </p>
                <p className="text-sm text-muted-foreground">Próx. fatura</p>
              </div>
            </div>

            
            {hasActiveSubscription && plan.interval && (<div className="space-y-2">
                <p className="text-sm font-medium">Intervalo de cobrança</p>
                <div className="inline-flex items-center bg-muted p-1 rounded-lg">
                  <button onClick={() => openIntervalModal('MONTHLY')} disabled={!canChangeInterval || intervalLoading} className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${currentInterval === 'MONTHLY'
                ? 'bg-background shadow-sm'
                : 'text-muted-foreground hover:text-foreground'} ${!canChangeInterval ? 'opacity-60 cursor-not-allowed' : ''}`}>
                    Mensal
                  </button>
                  <button onClick={() => openIntervalModal('YEARLY')} disabled={!canChangeInterval || intervalLoading} className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${currentInterval === 'YEARLY'
                ? 'bg-background shadow-sm'
                : 'text-muted-foreground hover:text-foreground'} ${!canChangeInterval ? 'opacity-60 cursor-not-allowed' : ''}`}>
                    Anual
                  </button>
                </div>
                {pendingIntervalChange && (<p className="text-xs text-muted-foreground">
                    Mudança para {pendingIntervalChange.interval === 'YEARLY' ? 'anual' : 'mensal'} em{' '}
                    {formatDate(pendingIntervalChange.effectiveAt)}
                  </p>)}
                {!pendingIntervalChange && (<p className="text-xs text-muted-foreground">
                    Você pode trocar o intervalo a qualquer momento.
                  </p>)}
              </div>)}

            <Separator />

            
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <p className="font-medium">
                  {billing.nextBillingDate ? 'Próxima cobrança' : 'Faturamento'}
                </p>
                <p className="text-sm text-muted-foreground">
                  {billing.nextBillingDate
            ? formatDate(billing.nextBillingDate)
            : 'Nenhuma cobrança programada'}
                </p>
              </div>
              <div className="flex gap-2">
                {!canManageSubscription ? (<Button onClick={handleUpgrade}>
                    <CreditCard className="h-4 w-4 mr-2"/>
                    Fazer Upgrade
                  </Button>) : (<Button variant="outline" onClick={handleManageSubscription} disabled={portalLoading}>
                    {portalLoading ? (<Loader2 className="h-4 w-4 mr-2 animate-spin"/>) : (<ExternalLink className="h-4 w-4 mr-2"/>)}
                    Gerenciar Assinatura
                  </Button>)}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <CheckoutModal open={showCheckoutModal} onOpenChange={setShowCheckoutModal} trialEligible={isTrialEligible} priceMonthly={status.prices.find(p => p.interval === 'MONTHLY')?.price} priceYearly={status.prices.find(p => p.interval === 'YEARLY')?.price}/>

      <Dialog open={intervalModalOpen} onOpenChange={handleIntervalModalOpenChange}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Alterar intervalo de cobrança</DialogTitle>
            <DialogDescription>
              Confirme os valores antes de atualizar sua assinatura.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="rounded-lg border p-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Intervalo atual</span>
                <span className="font-medium">{INTERVAL_LABELS[currentInterval]}</span>
              </div>
              <div className="flex items-center justify-between mt-2">
                <span className="text-muted-foreground">Novo intervalo</span>
                <span className="font-medium">
                  {intervalTarget ? INTERVAL_LABELS[intervalTarget] : '-'}
                </span>
              </div>
            </div>

            <div className="rounded-lg border p-3 text-sm space-y-2">
              <div className="border-t-0 flex justify-between font-semibold">
                <span>Valor</span>
                {intervalTarget === 'YEARLY' ? (<span className="text-right">
                    <span className="text-xs text-muted-foreground mr-1">
                      Equivalente a
                    </span>
                    {formatPrice(targetTotal)}/mês
                    <span className="block text-xs text-muted-foreground font-normal">
                      (1x de {formatPrice(targetTotal * 12)}/ano)
                    </span>
                  </span>) : (<span>{formatPrice(targetTotal)}/mês</span>)}
              </div>
            </div>

            {intervalTarget && (<p className="text-xs text-muted-foreground">
                {intervalTarget === 'YEARLY'
                ? 'A cobrança anual é feita à vista e renova automaticamente a cada 12 meses.'
                : 'A mudança para o plano mensal pode ser aplicada no próximo ciclo de cobrança se houver redução de valor.'}
              </p>)}

            {currentPriceEntry && targetPriceEntry && intervalTarget && (<div className="rounded-lg border p-3 text-xs text-muted-foreground">
                Valor atual: {formatPrice(currentTotal)}/mês • Novo valor:{' '}
                {formatPrice(targetTotal)}/mês
              </div>)}
          </div>

          <DialogFooter className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
            <Button variant="outline" onClick={() => handleIntervalModalOpenChange(false)} disabled={intervalLoading}>
              Cancelar
            </Button>
            <Button onClick={handleConfirmIntervalChange} disabled={intervalLoading || !intervalTarget}>
              {intervalLoading ? (<>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin"/>
                  Atualizando...
                </>) : ('Confirmar alteração')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>);
}
