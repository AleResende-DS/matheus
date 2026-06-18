export type UserRole = 'DOCTOR' | 'SECRETARY';
export type Gender = 'MALE' | 'FEMALE' | 'OTHER';
export interface User {
    id: string;
    name: string;
    email: string;
    phone?: string;
    crm?: string;
    specialty?: string;
    subSpecialty?: string;
    photo?: string;
    isActive: boolean;
    emailVerified: boolean;
    createdAt: Date;
    updatedAt: Date;
}
export interface Consultation {
    id: string;
    doctorId: string;
    transcriptionText?: string;
    startedAt?: Date;
    completedAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}
export interface ConsultationStats {
    total: number;
    totalAudioSeconds: number;
    avgAudioSeconds: number;
    totalDocuments: number;
    todayCount: number;
    totalAlerts: number;
    criticalAlerts: number;
    highAlerts: number;
    mediumAlerts: number;
    lowAlerts: number;
    alertRate: number;
    totalWords: number;
    examesTranscritos: number;
    mostProductiveDay: {
        weekday: number;
        count: number;
    } | null;
    securityRate: number;
    securityTotal: number;
    consultationsWithDocsCount: number;
    dailyCounts: {
        date: string;
        count: number;
    }[];
}
export interface RecentConsultation {
    id: string;
    title: string | null;
    createdAt: string;
    startedAt: string | null;
    patientId: string | null;
    patientName: string | null;
    documentsCount: number;
}
export type DocumentType = 'PRESCRIPTION' | 'EXAM_REQUEST' | 'REFERRAL' | 'CERTIFICATE' | 'REPORT' | 'OTHER';
export interface Document {
    id: string;
    consultationId: string;
    type: DocumentType;
    title: string;
    content: Record<string, unknown>;
    createdAt: Date;
    updatedAt: Date;
}
export interface ApiResponse<T> {
    success: boolean;
    data?: T;
    error?: string;
    message?: string;
}
export interface PaginatedResponse<T> {
    data: T[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
}
export interface PaginationParams {
    page?: number;
    pageSize?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
}
