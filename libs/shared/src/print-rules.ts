import { type PrescriptionData, type PrescriptionMedication, type MedicationClassification, type ReferralData, type ReferralItem, type StructuredDocumentData, CLASSIFICATION_LABELS, CLASSIFICATION_MAX_PER_PAGE, } from './structured-documents';
export interface PrintablePrescriptionPage {
    title: string;
    classification: MedicationClassification;
    medications: PrescriptionMedication[];
    pageNumber?: number;
    totalPages?: number;
    generalObservations?: string;
}
export function splitPrescription(data: PrescriptionData): PrintablePrescriptionPage[] {
    const groups: Record<MedicationClassification, PrescriptionMedication[]> = {
        common: [],
        retention: [],
        blue: [],
        yellow: [],
    };
    for (const med of data.medications) {
        groups[med.classification].push(med);
    }
    const pages: PrintablePrescriptionPage[] = [];
    const order: MedicationClassification[] = ['common', 'retention', 'blue', 'yellow'];
    for (const classification of order) {
        const meds = groups[classification];
        if (meds.length === 0)
            continue;
        const maxPerPage = CLASSIFICATION_MAX_PER_PAGE[classification];
        const title = CLASSIFICATION_LABELS[classification];
        if (maxPerPage === Infinity) {
            pages.push({
                title,
                classification,
                medications: meds,
                generalObservations: data.generalObservations,
            });
        }
        else {
            const chunks: PrescriptionMedication[][] = [];
            for (let i = 0; i < meds.length; i += maxPerPage) {
                chunks.push(meds.slice(i, i + maxPerPage));
            }
            for (let i = 0; i < chunks.length; i++) {
                pages.push({
                    title,
                    classification,
                    medications: chunks[i],
                    pageNumber: chunks.length > 1 ? i + 1 : undefined,
                    totalPages: chunks.length > 1 ? chunks.length : undefined,
                    generalObservations: data.generalObservations,
                });
            }
        }
    }
    return pages;
}
export interface PrintableReferralPage {
    title: string;
    referral: ReferralItem;
}
export function splitReferrals(data: ReferralData): PrintableReferralPage[] {
    return data.referrals.map((referral) => ({
        title: `Encaminhamento Médico — ${referral.destinationSpecialty}`,
        referral,
    }));
}
const DOC_TYPE_ORDER: Record<string, number> = {
    PRESCRIPTION: 1,
    EXAM_REQUEST: 2,
    CERTIFICATE: 3,
    REFERRAL: 4,
    ATTENDANCE_DECLARATION: 5,
};
export interface BatchDocument {
    id: string;
    title: string;
    markdown?: string | null;
    structuredData?: StructuredDocumentData | null;
    type?: string;
}
export function sortDocumentsForPrint<T extends BatchDocument>(documents: T[]): T[] {
    return [...documents].sort((a, b) => {
        const typeA = a.structuredData?.type || a.type || 'OTHER';
        const typeB = b.structuredData?.type || b.type || 'OTHER';
        return (DOC_TYPE_ORDER[typeA] ?? 99) - (DOC_TYPE_ORDER[typeB] ?? 99);
    });
}
