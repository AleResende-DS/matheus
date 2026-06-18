export type BiologicalGender = 'male' | 'female' | 'intersex';
export interface PatientMedicalData {
    biologicalGender?: BiologicalGender;
    bloodType?: string;
    allergies?: string[];
    familyHistory?: string[];
    personalHistory?: string[];
    activeMedications?: string[];
    activeDiagnoses?: string[];
    surgicalHistory?: string[];
    observations?: string;
}
export interface Patient {
    id: string;
    userId: string;
    name: string;
    cpf?: string | null;
    birthDate?: string | null;
    email?: string | null;
    phone?: string | null;
    zipCode?: string | null;
    street?: string | null;
    number?: string | null;
    complement?: string | null;
    neighborhood?: string | null;
    city?: string | null;
    state?: string | null;
    medicalData?: PatientMedicalData | null;
    aiSummary?: string | null;
    aiSummaryUpdatedAt?: string | null;
    createdAt: string;
    updatedAt: string;
}
export interface PatientSearchResult {
    id: string;
    name: string;
    cpf: string | null;
    birthDate: string | null;
}
export interface PatientDetail extends Patient {
    consultations: {
        id: string;
        title: string | null;
        createdAt: string;
        completedAt: string | null;
        documentsCount: number;
    }[];
}
export interface CreatePatientData {
    name: string;
    cpf?: string;
    birthDate?: string;
    email?: string;
    phone?: string;
    zipCode?: string;
    street?: string;
    number?: string;
    complement?: string;
    neighborhood?: string;
    city?: string;
    state?: string;
    medicalData?: PatientMedicalData;
}
export type UpdatePatientData = Partial<CreatePatientData>;
