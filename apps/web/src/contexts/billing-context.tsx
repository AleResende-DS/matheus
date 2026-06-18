'use client';
import { createContext, useContext, useEffect, useState, useCallback, ReactNode, } from 'react';
import { api, BillingStatusResponse, onSubscriptionBlocked } from '@/lib/api';
import { useAuth } from './auth-context';
import { CheckoutModal } from '@/components/billing/CheckoutModal';
interface BillingContextType {
    status: BillingStatusResponse | null;
    isLoading: boolean;
    canCreateConsultation: boolean;
    isBlocked: boolean;
    isReadOnly: boolean;
    isTrialPhase1: boolean;
    showCheckoutModal: () => void;
    hideCheckoutModal: () => void;
    refetch: () => Promise<void>;
}
const BillingContext = createContext<BillingContextType | undefined>(undefined);
export function BillingProvider({ children }: {
    children: ReactNode;
}) {
    const { isAuthenticated } = useAuth();
    const [status, setStatus] = useState<BillingStatusResponse | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
    const fetchStatus = useCallback(async () => {
        if (!isAuthenticated) {
            setIsLoading(false);
            return;
        }
        try {
            const data = await api.getBillingStatus();
            setStatus(data);
        }
        catch (error) {
            console.error('Failed to fetch billing status:', error);
        }
        finally {
            setIsLoading(false);
        }
    }, [isAuthenticated]);
    useEffect(() => {
        fetchStatus();
    }, [fetchStatus]);
    useEffect(() => {
        const unsubscribe = onSubscriptionBlocked(() => {
            if (!status && isAuthenticated) {
                fetchStatus();
            }
            setCheckoutModalOpen(true);
        });
        return unsubscribe;
    }, [fetchStatus, isAuthenticated, status]);
    const refetch = useCallback(async () => {
        setIsLoading(true);
        await fetchStatus();
    }, [fetchStatus]);
    const showCheckoutModal = useCallback(() => {
        setCheckoutModalOpen(true);
    }, []);
    const hideCheckoutModal = useCallback(() => {
        setCheckoutModalOpen(false);
    }, []);
    const canCreateConsultation = status?.canCreateConsultation ?? true;
    const isBlocked = status?.trial?.isBlocked ?? false;
    const isReadOnly = status?.isReadOnly ?? false;
    const isTrialPhase1 = status?.trial?.phase === 'PHASE_1' &&
        status?.plan?.status !== 'ACTIVE' &&
        status?.plan?.status !== 'COMPLIMENTARY';
    const priceMonthly = status?.prices?.find(p => p.interval === 'MONTHLY')?.price;
    const priceYearly = status?.prices?.find(p => p.interval === 'YEARLY')?.price;
    return (<BillingContext.Provider value={{
            status,
            isLoading,
            canCreateConsultation,
            isBlocked,
            isReadOnly,
            isTrialPhase1,
            showCheckoutModal,
            hideCheckoutModal,
            refetch,
        }}>
      {children}

      {isAuthenticated && (<CheckoutModal open={checkoutModalOpen} onOpenChange={setCheckoutModalOpen} trialEligible={isTrialPhase1} priceMonthly={priceMonthly} priceYearly={priceYearly}/>)}
    </BillingContext.Provider>);
}
export function useBilling() {
    const context = useContext(BillingContext);
    if (context === undefined) {
        throw new Error('useBilling must be used within a BillingProvider');
    }
    return context;
}
export function useBillingSafe() {
    const context = useContext(BillingContext);
    return {
        status: context?.status ?? null,
        isLoading: context?.isLoading ?? false,
        canCreateConsultation: context?.canCreateConsultation ?? true,
        isBlocked: context?.isBlocked ?? false,
        isReadOnly: context?.isReadOnly ?? false,
        isTrialPhase1: context?.isTrialPhase1 ?? false,
        showCheckoutModal: context?.showCheckoutModal ?? (() => { }),
        hideCheckoutModal: context?.hideCheckoutModal ?? (() => { }),
        refetch: context?.refetch ?? (async () => { }),
    };
}
