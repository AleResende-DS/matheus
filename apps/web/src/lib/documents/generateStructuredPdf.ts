import { Document, Page, Text, View, StyleSheet, pdf, } from "@react-pdf/renderer";
import { createElement } from "react";
import type { PrescriptionMedication, ExamRequestData, CertificateData, AttendanceDeclarationData, ReferralItem, MedicationClassification, } from "@yourbrand/shared";
import { splitPrescription, splitReferrals, sortDocumentsForPrint, } from "@yourbrand/shared";
import type { BatchDocument, PrintablePrescriptionPage, PrintableReferralPage } from "@yourbrand/shared";
import { type PaperSize, parseMarkdown } from "./generatePdf";
export interface DoctorInfo {
    name: string;
    crm?: string;
    rqe?: string;
    specialty?: string;
    subSpecialty?: string;
    clinicName?: string;
    address?: string;
    addressNumber?: string;
    neighborhood?: string;
    city?: string;
    state?: string;
    phone?: string;
}
export interface PatientInfo {
    name: string;
    cpf?: string;
    address?: string;
    city?: string;
    state?: string;
    age?: number;
    birthDate?: string;
    sex?: string;
}
export interface StructuredPdfOptions {
    documents: BatchDocument[];
    paperSize: PaperSize;
    doctor: DoctorInfo;
    patient: PatientInfo;
}
interface PrintPage {
    docTypeLabel: string;
    docType: string;
    classification?: string;
    renderBody: (styles: ReturnType<typeof createStyles>) => ReturnType<typeof createElement>;
    includePatientSignature?: boolean;
}
const PAPER_CONFIG = {
    A5: {
        size: "A5" as const,
        padding: 28,
        fontSize: {
            header: 8,
            headerName: 10,
            docType: 9,
            patient: 8,
            body: 8.5,
            footer: 7,
            signature: 7.5,
        },
        spacing: {
            sectionGap: 6,
            itemGap: 3,
            signatureLineWidth: 100,
        },
    },
    A4: {
        size: "A4" as const,
        padding: 42,
        fontSize: {
            header: 9,
            headerName: 12,
            docType: 11,
            patient: 9,
            body: 10,
            footer: 8,
            signature: 9,
        },
        spacing: {
            sectionGap: 10,
            itemGap: 4,
            signatureLineWidth: 140,
        },
    },
};
const COLORS = {
    text: "#1e293b",
    textDark: "#0f172a",
    textMuted: "#64748b",
    border: "#e2e8f0",
    teal: "#0d9488",
};
function createStyles(paperSize: PaperSize) {
    const config = PAPER_CONFIG[paperSize];
    const fs = config.fontSize;
    const sp = config.spacing;
    return StyleSheet.create({
        page: {
            paddingHorizontal: config.padding,
            paddingTop: config.padding * 0.5,
            paddingBottom: config.padding,
            fontFamily: "Helvetica",
            fontSize: fs.body,
            color: COLORS.text,
            backgroundColor: "#ffffff",
            flexDirection: "column",
        },
        header: {
            alignItems: "center",
            paddingBottom: sp.sectionGap * 0.7,
            borderBottomWidth: 1.5,
            borderBottomColor: COLORS.border,
            marginBottom: sp.sectionGap * 0.7,
        },
        headerName: {
            fontFamily: "Helvetica-Bold",
            fontSize: fs.headerName,
            color: COLORS.textDark,
            textAlign: "center",
        },
        headerClinic: {
            fontSize: fs.header,
            color: COLORS.textMuted,
            textAlign: "center",
            marginTop: 1,
        },
        headerCrm: {
            fontSize: fs.header,
            color: COLORS.textMuted,
            textAlign: "center",
            marginTop: 1,
        },
        headerAddress: {
            fontSize: fs.header - 1,
            color: COLORS.textMuted,
            textAlign: "center",
            marginTop: 1,
        },
        docTypeLabel: {
            fontFamily: "Helvetica-Bold",
            fontSize: fs.docType,
            color: COLORS.textDark,
            textAlign: "center",
            paddingVertical: sp.sectionGap,
            borderBottomWidth: 0.5,
            borderBottomColor: COLORS.border,
            marginBottom: sp.sectionGap,
        },
        patientInfo: {
            marginBottom: sp.sectionGap,
            paddingBottom: sp.sectionGap,
            borderBottomWidth: 0.5,
            borderBottomColor: COLORS.border,
        },
        patientLine: {
            fontSize: fs.patient,
            color: COLORS.text,
            marginBottom: 2,
        },
        bold: {
            fontFamily: "Helvetica-Bold",
        },
        body: {
            flex: 1,
            marginBottom: sp.sectionGap,
        },
        medicationItem: {
            marginBottom: sp.itemGap + 2,
            paddingBottom: sp.itemGap,
            borderBottomWidth: 0.3,
            borderBottomColor: COLORS.border,
        },
        medicationName: {
            fontFamily: "Helvetica-Bold",
            fontSize: fs.body,
            color: COLORS.textDark,
            marginBottom: 1,
        },
        medicationDetail: {
            fontSize: fs.body - 0.5,
            color: COLORS.textMuted,
            marginBottom: 1,
        },
        examCategory: {
            fontFamily: "Helvetica-Bold",
            fontSize: fs.body,
            color: COLORS.textDark,
            marginTop: sp.itemGap + 2,
            marginBottom: sp.itemGap,
        },
        examItem: {
            fontSize: fs.body,
            color: COLORS.text,
            marginBottom: sp.itemGap,
            paddingLeft: 8,
        },
        bodyText: {
            fontSize: fs.body,
            color: COLORS.text,
            lineHeight: 1.5,
            marginBottom: sp.itemGap,
        },
        referralField: {
            marginBottom: sp.itemGap + 2,
        },
        referralLabel: {
            fontFamily: "Helvetica-Bold",
            fontSize: fs.body - 0.5,
            color: COLORS.textMuted,
            marginBottom: 1,
        },
        referralValue: {
            fontSize: fs.body,
            color: COLORS.text,
        },
        footer: {
            marginTop: "auto",
            paddingTop: sp.sectionGap,
            borderTopWidth: 0.5,
            borderTopColor: COLORS.border,
        },
        footerDate: {
            fontSize: fs.footer,
            color: COLORS.textMuted,
            textAlign: "right",
            marginBottom: sp.sectionGap + 4,
        },
        signatureBlock: {
            alignItems: "flex-end",
            marginTop: sp.sectionGap + 4,
        },
        signatureLine: {
            borderTopWidth: 0.5,
            borderTopColor: COLORS.text,
            width: sp.signatureLineWidth,
            marginBottom: 3,
        },
        signatureName: {
            fontFamily: "Helvetica-Bold",
            fontSize: fs.signature,
            color: COLORS.textDark,
            textAlign: "right",
        },
        signatureDetail: {
            fontSize: fs.signature - 0.5,
            color: COLORS.textMuted,
            textAlign: "right",
        },
        patientSignatureLabel: {
            fontSize: fs.signature - 0.5,
            color: COLORS.textMuted,
            textAlign: "center",
        },
    });
}
const UNITS_PT = [
    "zero", "um", "dois", "três", "quatro", "cinco",
    "seis", "sete", "oito", "nove", "dez",
    "onze", "doze", "treze", "quatorze", "quinze",
    "dezesseis", "dezessete", "dezoito", "dezenove",
];
const TENS_PT = [
    "", "", "vinte", "trinta", "quarenta", "cinquenta",
    "sessenta", "setenta", "oitenta", "noventa",
];
export function numberToExtenso(n: number): string {
    if (n < 0 || n > 99)
        return String(n);
    if (n < 20)
        return UNITS_PT[n];
    const tens = Math.floor(n / 10);
    const unit = n % 10;
    if (unit === 0)
        return TENS_PT[tens];
    return `${TENS_PT[tens]} e ${UNITS_PT[unit]}`;
}
function formatDateExtenso(date: Date, city?: string): string {
    const months = [
        "janeiro", "fevereiro", "março", "abril", "maio", "junho",
        "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
    ];
    const day = date.getDate();
    const month = months[date.getMonth()];
    const year = date.getFullYear();
    const location = city || "São Paulo";
    return `${location}, ${day} de ${month} de ${year}`;
}
function capitalizeWords(text: string): string {
    return text.replace(/\b\w/g, (c) => c.toUpperCase());
}
function formatPhoneMask(phone: string): string {
    const digits = phone.replace(/\D/g, "");
    if (digits.length === 11) {
        return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
    }
    if (digits.length === 10) {
        return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    }
    return phone;
}
function buildDoctorCrmLine(doctor: DoctorInfo): string {
    const parts: string[] = [];
    if (doctor.crm)
        parts.push(`CRM ${doctor.crm}`);
    if (doctor.rqe)
        parts.push(`RQE ${doctor.rqe}`);
    return parts.join(" | ");
}
function buildDoctorAddressLine(doctor: DoctorInfo): string {
    const parts: string[] = [];
    if (doctor.address) {
        const addr = doctor.addressNumber
            ? `${doctor.address}, ${doctor.addressNumber}`
            : doctor.address;
        parts.push(addr);
    }
    if (doctor.neighborhood)
        parts.push(doctor.neighborhood);
    if (doctor.city)
        parts.push(doctor.city);
    if (doctor.state)
        parts.push(doctor.state);
    const addr = parts.join(", ");
    const formattedPhone = doctor.phone ? formatPhoneMask(doctor.phone) : "";
    if (addr && formattedPhone)
        return `${addr} | Tel: ${formattedPhone}`;
    if (formattedPhone)
        return `Tel: ${formattedPhone}`;
    return addr;
}
function renderHeader(doctor: DoctorInfo, styles: ReturnType<typeof createStyles>) {
    const clinicLine = doctor.clinicName
        ? doctor.specialty
            ? `${doctor.clinicName} — ${doctor.specialty}`
            : doctor.clinicName
        : doctor.specialty || "";
    const crmLine = buildDoctorCrmLine(doctor);
    const addressLine = buildDoctorAddressLine(doctor);
    const children: ReturnType<typeof createElement>[] = [
        createElement(Text, { style: styles.headerName }, `Dr. ${doctor.name}`),
    ];
    if (clinicLine) {
        children.push(createElement(Text, { style: styles.headerClinic }, clinicLine));
    }
    if (crmLine) {
        children.push(createElement(Text, { style: styles.headerCrm }, crmLine));
    }
    if (addressLine) {
        children.push(createElement(Text, { style: styles.headerAddress }, addressLine));
    }
    return createElement(View, { style: styles.header }, ...children);
}
function formatEmissionDate(): string {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, "0");
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const yyyy = now.getFullYear();
    const hh = String(now.getHours()).padStart(2, "0");
    const min = String(now.getMinutes()).padStart(2, "0");
    return `${dd}/${mm}/${yyyy}, ${hh}:${min}`;
}
function renderPatientInfo(patient: PatientInfo, docType: string, classification: string | undefined, styles: ReturnType<typeof createStyles>) {
    const isDeclaracao = docType === "ATTENDANCE_DECLARATION";
    const isPrescription = docType === "PRESCRIPTION";
    const isControlled = classification === "retention" ||
        classification === "blue" ||
        classification === "yellow";
    const showCpf = !isDeclaracao && !(isPrescription && !isControlled) && !!patient.cpf;
    const hasExtraPatientInfo = showCpf || isControlled;
    const lines: ReturnType<typeof createElement>[] = [];
    const row1Children: ReturnType<typeof createElement>[] = [
        createElement(Text, { key: "name", style: { ...styles.patientLine, flex: 1 } }, createElement(Text, { style: styles.bold }, "Paciente: "), patient.name),
    ];
    if (showCpf) {
        row1Children.push(createElement(Text, { key: "cpf", style: { ...styles.patientLine, marginLeft: 12 } }, createElement(Text, { style: styles.bold }, "CPF: "), patient.cpf!));
    }
    if (!hasExtraPatientInfo) {
        row1Children.push(createElement(Text, { key: "emission", style: { ...styles.patientLine, marginLeft: 12 } }, createElement(Text, { style: styles.bold }, "Emissão: "), formatEmissionDate()));
    }
    lines.push(createElement(View, { key: "row1", style: { flexDirection: "row" as const, alignItems: "baseline" as const, marginBottom: 2 } }, ...row1Children));
    if (hasExtraPatientInfo) {
        const row2Children: ReturnType<typeof createElement>[] = [];
        if (isControlled && patient.age !== undefined) {
            const birthText = patient.birthDate ? ` (${patient.birthDate})` : "";
            row2Children.push(createElement(Text, { key: "age", style: styles.patientLine }, createElement(Text, { style: styles.bold }, "Idade: "), `${patient.age} anos${birthText}`));
        }
        if (isControlled && patient.sex) {
            row2Children.push(createElement(Text, { key: "sex", style: { ...styles.patientLine, marginLeft: row2Children.length > 0 ? 12 : 0 } }, createElement(Text, { style: styles.bold }, "Sexo: "), patient.sex));
        }
        row2Children.push(createElement(View, { key: "spacer", style: { flex: 1 } }));
        row2Children.push(createElement(Text, { key: "emission", style: styles.patientLine }, createElement(Text, { style: styles.bold }, "Emissão: "), formatEmissionDate()));
        lines.push(createElement(View, { key: "row2", style: { flexDirection: "row" as const, alignItems: "baseline" as const, marginBottom: 2 } }, ...row2Children));
    }
    if (isPrescription && isControlled && patient.address) {
        const addrParts = [patient.address, patient.city, patient.state]
            .filter(Boolean)
            .join(", ");
        lines.push(createElement(Text, { key: "row3", style: styles.patientLine }, createElement(Text, { style: styles.bold }, "Endereço: "), addrParts));
    }
    return createElement(View, { style: styles.patientInfo }, ...lines);
}
function renderDoctorSignature(doctor: DoctorInfo, styles: ReturnType<typeof createStyles>) {
    const crmLine = buildDoctorCrmLine(doctor);
    const specialtyLine = [doctor.specialty, doctor.subSpecialty]
        .filter(Boolean)
        .join(" | ");
    const children: ReturnType<typeof createElement>[] = [
        createElement(View, { style: styles.signatureLine }),
        createElement(Text, { style: styles.signatureName }, `Dr. ${doctor.name}`),
    ];
    if (crmLine) {
        children.push(createElement(Text, { style: styles.signatureDetail }, crmLine));
    }
    if (specialtyLine) {
        children.push(createElement(Text, { style: styles.signatureDetail }, specialtyLine));
    }
    return createElement(View, { style: styles.signatureBlock }, ...children);
}
function renderPatientSignature(styles: ReturnType<typeof createStyles>) {
    return createElement(View, { style: styles.signatureBlock }, createElement(View, { style: styles.signatureLine }), createElement(Text, { style: styles.patientSignatureLabel }, "Paciente / Responsável"), createElement(Text, { style: styles.patientSignatureLabel }, "(Autorizo a inclusão do CID-10)"));
}
function renderFooter(doctor: DoctorInfo, styles: ReturnType<typeof createStyles>, options?: {
    includePatientSignature?: boolean;
}) {
    const children: ReturnType<typeof createElement>[] = [];
    if (options?.includePatientSignature) {
        const sigRow = createElement(View, {
            style: {
                flexDirection: "row",
                justifyContent: "space-around",
                alignItems: "flex-end",
            },
        }, renderPatientSignature(styles), renderDoctorSignature(doctor, styles));
        children.push(sigRow);
    }
    else {
        children.push(renderDoctorSignature(doctor, styles));
    }
    return createElement(View, { style: styles.footer }, ...children);
}
const ROUTE_DISPLAY_NAMES: Record<string, string> = {
    oral: "USO ORAL",
    topical: "USO TÓPICO",
    injectable: "USO INJETÁVEL",
    inhaled: "USO INALATÓRIO",
    nasal: "USO NASAL",
    ophthalmic: "USO OFTÁLMICO",
    otic: "USO OTOLÓGICO",
    rectal: "USO RETAL",
    vaginal: "USO VAGINAL",
    sublingual: "USO SUBLINGUAL",
    transdermal: "USO TRANSDÉRMICO",
    subcutaneous: "USO SUBCUTÂNEO",
    intramuscular: "USO INTRAMUSCULAR",
    intravenous: "USO ENDOVENOSO",
};
function renderPrescriptionBody(page: PrintablePrescriptionPage, styles: ReturnType<typeof createStyles>) {
    const routeGroups: Record<string, {
        med: PrescriptionMedication;
        globalIdx: number;
    }[]> = {};
    page.medications.forEach((med, idx) => {
        const route = med.route || "oral";
        if (!routeGroups[route])
            routeGroups[route] = [];
        routeGroups[route].push({ med, globalIdx: idx });
    });
    const items: any[] = [];
    let medNumber = 0;
    const routeEntries = Object.entries(routeGroups);
    for (let rIdx = 0; rIdx < routeEntries.length; rIdx++) {
        const [route, meds] = routeEntries[rIdx];
        const routeLabel = ROUTE_DISPLAY_NAMES[route] || `USO ${route.toUpperCase()}`;
        items.push(createElement(View, {
            key: `route-${route}`,
            style: {
                marginTop: rIdx > 0 ? 10 : 0,
                marginBottom: 6,
                borderBottomWidth: 0.5,
                borderBottomColor: COLORS.text,
                paddingBottom: 3,
            },
        }, createElement(Text, {
            style: {
                fontFamily: "Helvetica-Bold",
                fontSize: styles.bodyText.fontSize || 10,
                color: COLORS.textDark,
            },
        }, routeLabel)));
        for (const { med } of meds) {
            medNumber++;
            const nameText = capitalizeWords(med.pharmacologicalName);
            const commercialText = med.commercialName ? ` (${med.commercialName})` : "";
            const doseText = med.dose ? ` ${med.dose}` : "";
            const leftText = `${medNumber}. ${nameText}${commercialText}${doseText}`;
            const rightText = `${med.quantity} ${med.quantityUnit}`;
            const firstLine = createElement(View, {
                style: {
                    flexDirection: "row" as const,
                    justifyContent: "space-between" as const,
                    alignItems: "flex-start" as const,
                    marginBottom: 1,
                },
            }, createElement(Text, {
                style: {
                    fontFamily: "Helvetica-Bold",
                    fontSize: styles.bodyText.fontSize || 10,
                    color: COLORS.textDark,
                    flex: 1,
                },
            }, leftText), createElement(Text, {
                style: {
                    fontFamily: "Helvetica-Bold",
                    fontSize: styles.bodyText.fontSize || 10,
                    color: COLORS.textDark,
                    textAlign: "right" as const,
                    marginLeft: 8,
                },
            }, rightText));
            const children: ReturnType<typeof createElement>[] = [firstLine];
            const posologyParts = [med.dosage, med.duration].filter(Boolean);
            if (posologyParts.length > 0) {
                children.push(createElement(Text, { style: { fontSize: (styles.bodyText.fontSize as number || 10) - 0.5, color: COLORS.text, marginBottom: 1 } }, posologyParts.join(" - ")));
            }
            if (med.observations) {
                children.push(createElement(Text, {
                    style: {
                        fontSize: (styles.bodyText.fontSize as number || 10) - 0.5,
                        color: COLORS.text,
                        fontFamily: "Helvetica-Oblique",
                        marginBottom: 1,
                    },
                }, med.observations));
            }
            items.push(createElement(View, { key: `med-${medNumber}`, style: { marginBottom: 10 } }, ...children));
        }
    }
    if (page.generalObservations) {
        items.push(createElement(Text, { key: "obs", style: styles.bodyText }, createElement(Text, { style: { fontFamily: "Helvetica-Bold" } }, "Observações Gerais: "), page.generalObservations));
    }
    return createElement(View, { style: styles.body }, ...items);
}
function renderExamRequestBody(exams: ExamRequestData["exams"], diagnosticHypothesis: string | undefined, generalClinicalIndication: string | undefined, styles: ReturnType<typeof createStyles>) {
    const children: ReturnType<typeof createElement>[] = [];
    if (diagnosticHypothesis) {
        children.push(createElement(Text, { key: "hyp", style: { ...styles.bodyText, marginBottom: 6 } }, createElement(Text, { style: { fontFamily: "Helvetica-Bold" } }, "Hipótese diagnóstica: "), diagnosticHypothesis));
    }
    if (generalClinicalIndication) {
        children.push(createElement(Text, { key: "ind", style: { ...styles.bodyText, marginBottom: 6 } }, createElement(Text, { style: { fontFamily: "Helvetica-Bold" } }, "Indicação clínica: "), generalClinicalIndication));
    }
    for (let i = 0; i < exams.length; i++) {
        children.push(createElement(Text, { key: `exam-${i}`, style: styles.examItem }, `• ${exams[i].name}`));
    }
    return createElement(View, { style: styles.body }, ...children);
}
function renderCertificateBody(data: CertificateData, styles: ReturnType<typeof createStyles>) {
    const children: ReturnType<typeof createElement>[] = [];
    if (data.templateText) {
        children.push(createElement(Text, { key: "tpl", style: styles.bodyText }, data.templateText));
    }
    else {
        const daysExtenso = numberToExtenso(data.days);
        const text = `Atesto para os devidos fins que o(a) paciente esteve sob meus cuidados médicos, sendo-lhe concedido repouso pelo período de ${daysExtenso} (${data.days}) dia(s).`;
        children.push(createElement(Text, { key: "tpl", style: styles.bodyText }, text));
    }
    if (data.includeIcd && data.icdCode) {
        const cid = data.icdDescription
            ? `CID-10: ${data.icdCode} — ${data.icdDescription}`
            : `CID-10: ${data.icdCode}`;
        children.push(createElement(Text, { key: "cid", style: styles.bodyText }, cid));
    }
    return createElement(View, { style: styles.body }, ...children);
}
function renderReferralBody(referral: ReferralItem, styles: ReturnType<typeof createStyles>) {
    const fields: Array<{
        label: string;
        value: string;
    }> = [
        { label: "Especialidade de destino", value: referral.destinationSpecialty },
        { label: "Hipótese diagnóstica", value: referral.diagnosticHypothesis },
        { label: "Resumo clínico", value: referral.clinicalSummary },
        { label: "Motivo do encaminhamento", value: referral.referralReason },
    ];
    if (referral.questionToSpecialist) {
        fields.push({
            label: "Pergunta ao especialista",
            value: referral.questionToSpecialist,
        });
    }
    const children = fields.map((f, i) => createElement(View, { key: i, style: styles.referralField }, createElement(Text, { style: styles.referralLabel }, f.label), createElement(Text, { style: styles.referralValue }, f.value)));
    return createElement(View, { style: styles.body }, ...children);
}
function renderAttendanceBody(data: AttendanceDeclarationData, patientName: string, styles: ReturnType<typeof createStyles>) {
    const dateStr = data.consultationDate;
    let text = `Declaro para os devidos fins que ${patientName} compareceu a esta unidade de saúde no dia ${dateStr}`;
    if (data.entryTime && data.exitTime) {
        text += `, no horário das ${data.entryTime} às ${data.exitTime}`;
    }
    else if (data.entryTime) {
        text += `, às ${data.entryTime}`;
    }
    text += ".";
    return createElement(View, { style: styles.body }, createElement(Text, { style: styles.bodyText }, text));
}
function renderInlineText(text: string): ReturnType<typeof createElement>[] {
    const parts: ReturnType<typeof createElement>[] = [];
    const regex = /(\*\*(.+?)\*\*|\*(.+?)\*|_(.+?)_|~~(.+?)~~|`(.+?)`|==(.+?)==|\[(.+?)\]\(.+?\))/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let k = 0;
    while ((match = regex.exec(text)) !== null) {
        if (match.index > lastIndex) {
            parts.push(createElement(Text, { key: k++ }, text.slice(lastIndex, match.index)));
        }
        if (match[2]) {
            parts.push(createElement(Text, { key: k++, style: { fontFamily: "Helvetica-Bold" } }, match[2]));
        }
        else if (match[3] || match[4]) {
            parts.push(createElement(Text, { key: k++, style: { fontFamily: "Helvetica-Oblique" } }, match[3] || match[4]));
        }
        else if (match[5] || match[6] || match[7] || match[8]) {
            parts.push(createElement(Text, { key: k++ }, match[5] || match[6] || match[7] || match[8]));
        }
        lastIndex = match.index + match[0].length;
    }
    if (lastIndex < text.length) {
        parts.push(createElement(Text, { key: k++ }, text.slice(lastIndex)));
    }
    return parts.length > 0 ? parts : [createElement(Text, { key: 0 }, text)];
}
function renderMarkdownBody(markdown: string, styles: ReturnType<typeof createStyles>) {
    const elements = parseMarkdown(markdown);
    return createElement(View, { style: styles.body }, ...elements.map((el, i) => {
        switch (el.type) {
            case "heading":
                return createElement(Text, { key: i, style: { ...styles.bodyText, fontFamily: "Helvetica-Bold", marginTop: 6, marginBottom: 2 } }, ...renderInlineText(el.content || ""));
            case "paragraph":
                return createElement(Text, { key: i, style: styles.bodyText }, ...renderInlineText(el.content || ""));
            case "list":
                return createElement(View, { key: i, style: { marginBottom: 4 } }, ...(el.items || []).map((item, j) => createElement(Text, { key: j, style: styles.bodyText }, `${el.ordered ? `${j + 1}.` : "•"} `, ...renderInlineText(item.text))));
            case "checklist":
                return createElement(View, { key: i, style: { marginBottom: 4 } }, ...(el.items || []).map((item, j) => createElement(Text, { key: j, style: styles.bodyText }, `${item.checked ? "☑" : "☐"} `, ...renderInlineText(item.text))));
            case "quote":
                return createElement(View, { key: i, style: { borderLeftWidth: 2, borderLeftColor: "#cccccc", paddingLeft: 8, marginVertical: 4 } }, createElement(Text, { style: { ...styles.bodyText, color: "#666666", fontFamily: "Helvetica-Oblique" } }, ...renderInlineText(el.content || "")));
            case "code":
                return createElement(View, { key: i, style: { backgroundColor: "#f5f5f5", padding: 6, borderRadius: 2, marginVertical: 4 } }, createElement(Text, { style: { fontFamily: "Courier" } }, el.content || ""));
            case "divider":
                return createElement(View, {
                    key: i,
                    style: { borderBottomWidth: 0.5, borderBottomColor: "#cccccc", marginVertical: 6 },
                });
            default:
                return el.content
                    ? createElement(Text, { key: i, style: styles.bodyText }, ...renderInlineText(el.content))
                    : null;
        }
    }));
}
export function buildPrintPages(documents: BatchDocument[], patient: PatientInfo): PrintPage[] {
    const sorted = sortDocumentsForPrint(documents);
    const pages: PrintPage[] = [];
    for (const doc of sorted) {
        if (!doc.structuredData) {
            if (doc.markdown) {
                const capturedMarkdown = doc.markdown;
                const capturedTitle = doc.title || "Documento";
                pages.push({
                    docTypeLabel: capturedTitle,
                    docType: doc.type || "OTHER",
                    renderBody: (styles) => renderMarkdownBody(capturedMarkdown, styles),
                });
            }
            continue;
        }
        const { type, data } = doc.structuredData;
        switch (type) {
            case "PRESCRIPTION": {
                const prescriptionPages = splitPrescription(data);
                for (const page of prescriptionPages) {
                    const capturedPage = page;
                    const printPage: PrintPage = {
                        docTypeLabel: page.title,
                        docType: "PRESCRIPTION",
                        classification: page.classification,
                        renderBody: (styles) => renderPrescriptionBody(capturedPage, styles),
                    };
                    pages.push(printPage);
                    if (page.classification === "retention") {
                        pages.push({
                            ...printPage,
                            docTypeLabel: `${page.title} — 2ª Via`,
                        });
                    }
                }
                break;
            }
            case "EXAM_REQUEST": {
                const examData = data as ExamRequestData;
                const nonImagingExams = examData.exams.filter((e) => (e.category || "Outros") !== "Imagem");
                const imagingExams = examData.exams.filter((e) => (e.category || "Outros") === "Imagem");
                const hyp = examData.diagnosticHypothesis;
                const ind = examData.generalClinicalIndication;
                if (nonImagingExams.length > 0) {
                    pages.push({
                        docTypeLabel: "Pedido de Exames",
                        docType: "EXAM_REQUEST",
                        renderBody: (styles) => renderExamRequestBody(nonImagingExams, hyp, ind, styles),
                    });
                }
                if (imagingExams.length > 0) {
                    pages.push({
                        docTypeLabel: "Pedido de Exames de Imagem",
                        docType: "EXAM_REQUEST",
                        renderBody: (styles) => renderExamRequestBody(imagingExams, hyp, ind, styles),
                    });
                }
                if (nonImagingExams.length === 0 && imagingExams.length === 0) {
                    pages.push({
                        docTypeLabel: "Pedido de Exames",
                        docType: "EXAM_REQUEST",
                        renderBody: (styles) => renderExamRequestBody([], hyp, ind, styles),
                    });
                }
                break;
            }
            case "CERTIFICATE": {
                const certData = data as CertificateData;
                const hasCid = certData.includeIcd && !!certData.icdCode;
                pages.push({
                    docTypeLabel: "Atestado Médico",
                    docType: "CERTIFICATE",
                    renderBody: (styles) => renderCertificateBody(certData, styles),
                    includePatientSignature: hasCid,
                });
                break;
            }
            case "REFERRAL": {
                const referralPages: PrintableReferralPage[] = splitReferrals(data);
                for (const rp of referralPages) {
                    const capturedReferral = rp.referral;
                    pages.push({
                        docTypeLabel: rp.title,
                        docType: "REFERRAL",
                        renderBody: (styles) => renderReferralBody(capturedReferral, styles),
                    });
                }
                break;
            }
            case "ATTENDANCE_DECLARATION": {
                const attData = data as AttendanceDeclarationData;
                const capturedPatientName = patient.name;
                pages.push({
                    docTypeLabel: "Declaração de Comparecimento",
                    docType: "ATTENDANCE_DECLARATION",
                    renderBody: (styles) => renderAttendanceBody(attData, capturedPatientName, styles),
                });
                break;
            }
        }
    }
    return pages;
}
export async function generateStructuredPdf(options: StructuredPdfOptions): Promise<Blob> {
    const { documents, paperSize, doctor, patient } = options;
    const config = PAPER_CONFIG[paperSize];
    const styles = createStyles(paperSize);
    const printPages = buildPrintPages(documents, patient);
    const pageElements = printPages.map((printPage, idx) => {
        return createElement(Page, { key: idx, size: config.size, style: styles.page }, renderHeader(doctor, styles), createElement(Text, { style: styles.docTypeLabel }, printPage.docTypeLabel), renderPatientInfo(patient, printPage.docType, printPage.classification, styles), printPage.renderBody(styles), renderFooter(doctor, styles, {
            includePatientSignature: printPage.includePatientSignature,
        }));
    });
    const doc = createElement(Document, null, ...pageElements);
    const blob = await pdf(doc).toBlob();
    return blob;
}
export function getPrintSummary(documents: BatchDocument[], patient: PatientInfo): {
    pageCount: number;
    labels: string[];
} {
    const printPages = buildPrintPages(documents, patient);
    return {
        pageCount: printPages.length,
        labels: printPages.map((p) => p.docTypeLabel),
    };
}
