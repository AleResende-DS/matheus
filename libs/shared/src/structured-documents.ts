export type MedicationRoute = 'oral' | 'topical' | 'injectable' | 'inhaled' | 'nasal' | 'ophthalmic' | 'otic' | 'rectal' | 'vaginal' | 'sublingual' | 'transdermal' | 'subcutaneous' | 'intramuscular' | 'intravenous';
export type MedicationClassification = 'common' | 'retention' | 'blue' | 'yellow';
export interface PrescriptionMedication {
    pharmacologicalName: string;
    commercialName?: string;
    pharmaceuticalForm?: string;
    dose: string;
    dosage: string;
    route: MedicationRoute;
    quantity: number;
    quantityUnit: string;
    duration?: string;
    observations?: string;
    classification: MedicationClassification;
}
export interface PrescriptionData {
    medications: PrescriptionMedication[];
    generalObservations?: string;
}
export const EXAM_CATEGORIES = [
    'Hematologia',
    'Bioquímica',
    'Marcadores inflamatórios',
    'Imunologia',
    'Hormônios',
    'Microbiologia',
    'Urina e fezes',
    'Imagem',
    'Outros',
] as const;
export type ExamCategory = (typeof EXAM_CATEGORIES)[number];
export interface ExamItem {
    name: string;
    clinicalIndication: string;
    suggested: boolean;
    category?: string;
}
export interface ExamRequestData {
    exams: ExamItem[];
    generalClinicalIndication?: string;
    diagnosticHypothesis?: string;
}
export interface CertificateData {
    days: number;
    icdCode?: string;
    icdDescription?: string;
    includeIcd: boolean;
    templateText?: string;
    patientName?: string;
    patientCpf?: string;
    consultationDate?: string;
    textSegments?: string[];
}
export interface ReferralItem {
    destinationSpecialty: string;
    diagnosticHypothesis: string;
    clinicalSummary: string;
    referralReason: string;
    questionToSpecialist?: string;
}
export interface ReferralData {
    referrals: ReferralItem[];
}
export interface AttendanceDeclarationData {
    consultationDate: string;
    entryTime?: string;
    exitTime?: string;
}
export type StructuredDocumentData = {
    type: 'PRESCRIPTION';
    data: PrescriptionData;
} | {
    type: 'EXAM_REQUEST';
    data: ExamRequestData;
} | {
    type: 'CERTIFICATE';
    data: CertificateData;
} | {
    type: 'REFERRAL';
    data: ReferralData;
} | {
    type: 'ATTENDANCE_DECLARATION';
    data: AttendanceDeclarationData;
};
export const STRUCTURED_TEMPLATE_KEYS = [
    'PRESCRICAO', 'PRESCRICAO_RECEITA', 'PEDIDO_EXAMES', 'ATESTADO',
    'ENCAMINHAMENTO', 'ENCAMINHAMENTO_MEDICO', 'DECLARACAO_COMPARECIMENTO',
] as const;
export function isStructuredTemplateKey(key: string): boolean {
    const normalized = String(key || '').toUpperCase();
    return (STRUCTURED_TEMPLATE_KEYS as readonly string[]).includes(normalized);
}
export const NO_AI_TEMPLATE_KEYS = ['DECLARACAO_COMPARECIMENTO'] as const;
export function isNoAiTemplateKey(key: string): boolean {
    const normalized = String(key || '').toUpperCase();
    return (NO_AI_TEMPLATE_KEYS as readonly string[]).includes(normalized);
}
export const CLASSIFICATION_LABELS: Record<MedicationClassification, string> = {
    common: 'Receituário Simples',
    retention: 'Receita de Controle Especial',
    blue: 'Notificação de Receita B',
    yellow: 'Notificação de Receita A',
};
export const CLASSIFICATION_MAX_PER_PAGE: Record<MedicationClassification, number> = {
    common: Infinity,
    retention: 3,
    blue: 1,
    yellow: 1,
};
