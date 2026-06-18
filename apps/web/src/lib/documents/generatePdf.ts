import { Document, Page, Text, View, StyleSheet, pdf, } from "@react-pdf/renderer";
import { createElement } from "react";
export type PaperSize = "A5" | "A4";
export interface DocumentToPrint {
    id: string;
    title: string;
    markdown: string;
}
export interface PdfGeneratorOptions {
    documents: DocumentToPrint[];
    paperSize: PaperSize;
    doctorName?: string;
    doctorCrm?: string;
}
const PAPER_CONFIG = {
    A5: {
        size: "A5" as const,
        padding: 28,
        fontSize: {
            body: 9,
            title: 13,
            h1: 12,
            h2: 11,
            h3: 10,
            footer: 7,
            logo: 16,
        },
        lineHeight: 1.5,
    },
    A4: {
        size: "A4" as const,
        padding: 42,
        fontSize: {
            body: 11,
            title: 16,
            h1: 15,
            h2: 13,
            h3: 12,
            footer: 9,
            logo: 20,
        },
        lineHeight: 1.6,
    },
};
const COLORS = {
    text: "#1e293b",
    textDark: "#0f172a",
    textMuted: "#64748b",
    textDoctor: "#334155",
    border: "#e2e8f0",
    borderLight: "#cbd5e1",
    teal: "#0d9488",
    background: "#f8fafc",
    backgroundCode: "#f1f5f9",
};
export interface ParsedElement {
    type: "heading" | "paragraph" | "list" | "checklist" | "quote" | "code" | "divider";
    level?: number;
    content?: string;
    items?: Array<{
        text: string;
        checked?: boolean;
    }>;
    ordered?: boolean;
}
export function parseMarkdown(markdown: string): ParsedElement[] {
    const lines = markdown.split("\n");
    const elements: ParsedElement[] = [];
    let i = 0;
    while (i < lines.length) {
        const line = lines[i].trim();
        if (!line) {
            i++;
            continue;
        }
        const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
        if (headingMatch) {
            elements.push({
                type: "heading",
                level: headingMatch[1].length,
                content: headingMatch[2],
            });
            i++;
            continue;
        }
        if (line === "---" || line === "***" || line === "___") {
            elements.push({ type: "divider" });
            i++;
            continue;
        }
        if (line.startsWith(">")) {
            const quoteLines: string[] = [];
            while (i < lines.length && lines[i].trim().startsWith(">")) {
                quoteLines.push(lines[i].trim().slice(1).trim());
                i++;
            }
            elements.push({ type: "quote", content: quoteLines.join(" ") });
            continue;
        }
        if (line.startsWith("```")) {
            const codeLines: string[] = [];
            i++;
            while (i < lines.length && !lines[i].trim().startsWith("```")) {
                codeLines.push(lines[i]);
                i++;
            }
            elements.push({ type: "code", content: codeLines.join("\n") });
            i++;
            continue;
        }
        if (line.startsWith("- [ ]") || line.startsWith("- [x]")) {
            const items: Array<{
                text: string;
                checked: boolean;
            }> = [];
            while (i < lines.length &&
                (lines[i].trim().startsWith("- [ ]") || lines[i].trim().startsWith("- [x]"))) {
                const itemLine = lines[i].trim();
                const checked = itemLine.startsWith("- [x]");
                const text = itemLine.slice(6).trim();
                items.push({ text, checked });
                i++;
            }
            elements.push({ type: "checklist", items });
            continue;
        }
        if (line.startsWith("- ") || line.startsWith("* ")) {
            const items: Array<{
                text: string;
            }> = [];
            while (i < lines.length &&
                (lines[i].trim().startsWith("- ") || lines[i].trim().startsWith("* "))) {
                items.push({ text: lines[i].trim().slice(2) });
                i++;
            }
            elements.push({ type: "list", items, ordered: false });
            continue;
        }
        if (/^\d+\.\s/.test(line)) {
            const items: Array<{
                text: string;
            }> = [];
            while (i < lines.length && /^\d+\.\s/.test(lines[i].trim())) {
                items.push({ text: lines[i].trim().replace(/^\d+\.\s/, "") });
                i++;
            }
            elements.push({ type: "list", items, ordered: true });
            continue;
        }
        elements.push({ type: "paragraph", content: line });
        i++;
    }
    return elements;
}
function processInlineText(text: string): string {
    return text
        .replace(/\*\*([^*]+)\*\*/g, "$1")
        .replace(/\*([^*]+)\*/g, "$1")
        .replace(/_([^_]+)_/g, "$1")
        .replace(/~~([^~]+)~~/g, "$1")
        .replace(/`([^`]+)`/g, "$1")
        .replace(/==([^=]+)==/g, "$1")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
}
function createStyles(paperSize: PaperSize) {
    const config = PAPER_CONFIG[paperSize];
    return StyleSheet.create({
        page: {
            padding: config.padding,
            fontFamily: "Helvetica",
            fontSize: config.fontSize.body,
            lineHeight: config.lineHeight,
            color: COLORS.text,
            backgroundColor: "#ffffff",
        },
        header: {
            flexDirection: "row",
            justifyContent: "center",
            alignItems: "center",
            paddingBottom: 16,
            borderBottomWidth: 2,
            borderBottomColor: COLORS.border,
            marginBottom: 12,
        },
        logoContainer: {
            flexDirection: "row",
            alignItems: "center",
        },
        logoPrimary: {
            fontFamily: "Helvetica-Bold",
            fontSize: config.fontSize.logo,
            color: COLORS.textDark,
        },
        logoAccent: {
            fontFamily: "Helvetica-Bold",
            fontSize: config.fontSize.logo,
            color: COLORS.teal,
        },
        content: {
            flex: 1,
        },
        title: {
            fontFamily: "Helvetica-Bold",
            fontSize: config.fontSize.title,
            color: COLORS.textDark,
            marginBottom: 12,
            paddingBottom: 6,
            borderBottomWidth: 1,
            borderBottomColor: COLORS.border,
        },
        heading1: {
            fontFamily: "Helvetica-Bold",
            fontSize: config.fontSize.h1,
            color: COLORS.textDark,
            marginTop: 12,
            marginBottom: 6,
        },
        heading2: {
            fontFamily: "Helvetica-Bold",
            fontSize: config.fontSize.h2,
            color: COLORS.textDark,
            marginTop: 10,
            marginBottom: 5,
        },
        heading3: {
            fontFamily: "Helvetica-Bold",
            fontSize: config.fontSize.h3,
            color: COLORS.textDark,
            marginTop: 8,
            marginBottom: 4,
        },
        paragraph: {
            marginBottom: 8,
            textAlign: "justify",
        },
        list: {
            marginBottom: 8,
            paddingLeft: 16,
        },
        listItem: {
            flexDirection: "row",
            marginBottom: 3,
        },
        listBullet: {
            width: 12,
            color: COLORS.text,
        },
        listNumber: {
            width: 16,
            color: COLORS.text,
        },
        listContent: {
            flex: 1,
        },
        checklistItem: {
            flexDirection: "row",
            alignItems: "flex-start",
            marginBottom: 3,
        },
        checkbox: {
            width: 10,
            height: 10,
            borderWidth: 1,
            borderColor: COLORS.borderLight,
            marginRight: 6,
            marginTop: 2,
        },
        checkboxChecked: {
            width: 10,
            height: 10,
            borderWidth: 1,
            borderColor: COLORS.teal,
            backgroundColor: COLORS.teal,
            marginRight: 6,
            marginTop: 2,
        },
        quote: {
            marginTop: 8,
            marginBottom: 8,
            paddingTop: 8,
            paddingBottom: 8,
            paddingLeft: 12,
            paddingRight: 12,
            borderLeftWidth: 3,
            borderLeftColor: COLORS.teal,
            backgroundColor: COLORS.background,
            fontStyle: "italic",
            color: COLORS.textMuted,
        },
        codeBlock: {
            marginTop: 8,
            marginBottom: 8,
            padding: 10,
            backgroundColor: COLORS.backgroundCode,
            borderWidth: 1,
            borderColor: COLORS.border,
            fontFamily: "Courier",
            fontSize: config.fontSize.body - 2,
        },
        divider: {
            borderTopWidth: 1,
            borderTopColor: COLORS.borderLight,
            marginTop: 12,
            marginBottom: 12,
        },
        footer: {
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            paddingTop: 12,
            borderTopWidth: 1,
            borderTopColor: COLORS.border,
            marginTop: "auto",
        },
        footerInfo: {
            flexDirection: "row",
            alignItems: "center",
        },
        footerDoctor: {
            fontFamily: "Helvetica-Bold",
            fontSize: config.fontSize.footer,
            color: COLORS.textDoctor,
            marginRight: 12,
        },
        footerText: {
            fontSize: config.fontSize.footer,
            color: COLORS.textMuted,
            marginRight: 12,
        },
    });
}
function renderElement(el: ParsedElement, index: number, styles: ReturnType<typeof createStyles>) {
    switch (el.type) {
        case "heading": {
            const style = el.level === 1
                ? styles.heading1
                : el.level === 2
                    ? styles.heading2
                    : styles.heading3;
            return createElement(Text, { key: index, style }, processInlineText(el.content || ""));
        }
        case "paragraph":
            return createElement(Text, { key: index, style: styles.paragraph }, processInlineText(el.content || ""));
        case "list":
            return createElement(View, { key: index, style: styles.list }, (el.items || []).map((item, itemIndex) => createElement(View, { key: itemIndex, style: styles.listItem }, createElement(Text, { style: el.ordered ? styles.listNumber : styles.listBullet }, el.ordered ? `${itemIndex + 1}.` : "•"), createElement(Text, { style: styles.listContent }, processInlineText(item.text)))));
        case "checklist":
            return createElement(View, { key: index, style: styles.list }, (el.items || []).map((item, itemIndex) => createElement(View, { key: itemIndex, style: styles.checklistItem }, createElement(View, {
                style: item.checked ? styles.checkboxChecked : styles.checkbox,
            }), createElement(Text, { style: styles.listContent }, processInlineText(item.text)))));
        case "quote":
            return createElement(View, { key: index, style: styles.quote }, createElement(Text, null, processInlineText(el.content || "")));
        case "code":
            return createElement(View, { key: index, style: styles.codeBlock }, createElement(Text, null, el.content || ""));
        case "divider":
            return createElement(View, { key: index, style: styles.divider });
        default:
            return null;
    }
}
export async function generatePdf(options: PdfGeneratorOptions): Promise<Blob> {
    const { documents, paperSize, doctorName, doctorCrm } = options;
    const config = PAPER_CONFIG[paperSize];
    const styles = createStyles(paperSize);
    const currentDate = new Date().toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
    const doc = createElement(Document, null, documents.map((doc, docIndex) => {
        const elements = parseMarkdown(doc.markdown);
        return createElement(Page, { key: docIndex, size: config.size, style: styles.page }, createElement(View, { style: styles.header }, createElement(View, { style: styles.logoContainer }, createElement(Text, { style: styles.logoPrimary }, "Your"), createElement(Text, { style: styles.logoAccent }, "Brand"))), createElement(View, { style: styles.content }, createElement(Text, { style: styles.title }, doc.title), ...elements.map((el, elIndex) => renderElement(el, elIndex, styles))), createElement(View, { style: styles.footer }, createElement(View, { style: styles.footerInfo }, doctorName && createElement(Text, { style: styles.footerDoctor }, doctorName), doctorCrm && createElement(Text, { style: styles.footerText }, `CRM ${doctorCrm}`), createElement(Text, { style: styles.footerText }, currentDate))));
    }));
    const blob = await pdf(doc).toBlob();
    return blob;
}
export function createBlobUrl(blob: Blob): string {
    return URL.createObjectURL(blob);
}
export function revokeBlobUrl(url: string): void {
    URL.revokeObjectURL(url);
}
