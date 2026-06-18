'use client';
import { createContext, useContext, useEffect, useState, useCallback, ReactNode, } from 'react';
import { useRouter } from 'next/navigation';
import { authClient, type Session } from '@/lib/auth-client';
import { api } from '@/lib/api';
interface User {
    id: string;
    name: string;
    email: string;
    emailVerified: boolean;
    image?: string | null;
    phone?: string | null;
    gender?: string | null;
    crm?: string | null;
    rqe?: string | null;
    specialty?: string | null;
    subSpecialty?: string | null;
    clinicName?: string | null;
    address?: string | null;
    addressNumber?: string | null;
    neighborhood?: string | null;
    city?: string | null;
    state?: string | null;
    zipCode?: string | null;
    photo?: string | null;
    photoUrl?: string | null;
    isActive?: boolean;
    deletionRequestedAt?: string | null;
    deletionScheduledAt?: string | null;
    createdAt?: Date;
    updatedAt?: Date;
}
interface RegisterData {
    name: string;
    email: string;
    password: string;
    gender?: string;
    phone?: string;
}
interface AuthContextType {
    user: User | null;
    session: Session | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    login: (email: string, password: string) => Promise<void>;
    register: (data: RegisterData) => Promise<void>;
    logout: () => Promise<void>;
    refreshSession: () => Promise<void>;
}
const AuthContext = createContext<AuthContextType | undefined>(undefined);
export function AuthProvider({ children }: {
    children: ReactNode;
}) {
    const [user, setUser] = useState<User | null>(null);
    const [session, setSession] = useState<Session | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const router = useRouter();
    const fetchProfile = useCallback(async (baseUser?: User) => {
        try {
            const profile = await api.getProfile();
            setUser((prev) => {
                const currentUser = prev ?? baseUser;
                if (!currentUser)
                    return prev;
                return {
                    ...currentUser,
                    image: profile?.image ?? currentUser.image,
                    photo: profile?.photo ?? currentUser.photo,
                    photoUrl: profile?.photoUrl ?? currentUser.photoUrl,
                    gender: profile?.gender ?? currentUser.gender,
                    crm: profile?.crm ?? currentUser.crm,
                    rqe: profile?.rqe ?? currentUser.rqe,
                    specialty: profile?.specialty ?? currentUser.specialty,
                    subSpecialty: profile?.subSpecialty ?? currentUser.subSpecialty,
                    clinicName: profile?.clinicName ?? currentUser.clinicName,
                    address: profile?.address ?? currentUser.address,
                    addressNumber: profile?.addressNumber ?? currentUser.addressNumber,
                    neighborhood: profile?.neighborhood ?? currentUser.neighborhood,
                    city: profile?.city ?? currentUser.city,
                    state: profile?.state ?? currentUser.state,
                    zipCode: profile?.zipCode ?? currentUser.zipCode,
                    phone: profile?.phone ?? currentUser.phone,
                    deletionRequestedAt: profile && 'deletionRequestedAt' in profile
                        ? (profile.deletionRequestedAt ?? null)
                        : (currentUser.deletionRequestedAt ?? null),
                    deletionScheduledAt: profile && 'deletionScheduledAt' in profile
                        ? (profile.deletionScheduledAt ?? null)
                        : (currentUser.deletionScheduledAt ?? null),
                };
            });
        }
        catch {
        }
    }, []);
    useEffect(() => {
        const loadSession = async () => {
            try {
                const sessionData = await authClient.getSession();
                if (sessionData.data?.session && sessionData.data?.user) {
                    setSession(sessionData.data as Session);
                    setUser(sessionData.data.user as User);
                    await fetchProfile(sessionData.data.user as User);
                }
            }
            catch (error) {
                console.error('Error loading session:', error);
            }
            finally {
                setIsLoading(false);
            }
        };
        loadSession();
    }, [fetchProfile]);
    const refreshSession = useCallback(async () => {
        try {
            const sessionData = await authClient.getSession();
            if (sessionData.data?.session && sessionData.data?.user) {
                setSession(sessionData.data as Session);
                setUser(sessionData.data.user as User);
                await fetchProfile(sessionData.data.user as User);
            }
        }
        catch (error) {
            console.error('Error refreshing session:', error);
        }
    }, [fetchProfile]);
    const login = useCallback(async (email: string, password: string) => {
        try {
            const result = await authClient.signIn.email({
                email,
                password,
                rememberMe: true,
            });
            if (result.error) {
                throw new Error(result.error.message || 'Erro ao fazer login');
            }
            await refreshSession();
            router.push('/consultations');
        }
        catch (error) {
            if (error instanceof Error) {
                throw error;
            }
            throw new Error('Erro ao fazer login');
        }
    }, [router, refreshSession]);
    const register = useCallback(async (data: RegisterData) => {
        try {
            const signUpResult = await authClient.signUp.email({
                email: data.email,
                password: data.password,
                name: data.name,
                ...(data.phone && { phone: data.phone }),
                ...(data.gender && { gender: data.gender }),
            });
            if (signUpResult.error) {
                throw new Error(signUpResult.error.message || 'Erro ao criar conta');
            }
            if (!signUpResult.data?.token) {
                router.push(`/verify-email?email=${encodeURIComponent(data.email)}`);
                return;
            }
            await refreshSession();
            router.push('/consultations');
        }
        catch (error) {
            if (error instanceof Error) {
                throw error;
            }
            throw new Error('Erro ao criar conta');
        }
    }, [router, refreshSession]);
    const logout = useCallback(async () => {
        try {
            await authClient.signOut();
        }
        catch (error) {
            console.error('Error signing out:', error);
        }
        finally {
            setUser(null);
            setSession(null);
            router.push('/login');
        }
    }, [router]);
    return (<AuthContext.Provider value={{
            user,
            session,
            isLoading,
            isAuthenticated: !!user && !!session,
            login,
            register,
            logout,
            refreshSession,
        }}>
      {children}
    </AuthContext.Provider>);
}
export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
