"use client";
import { forwardRef, useMemo } from "react";
import { markdownToHtml } from "@/lib/documents/markdownToHtml";
function YourBrandLogo({ className, style }: {
    className?: string;
    style?: React.CSSProperties;
}) {
    return (<svg className={className} style={style} viewBox="0 0 220 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="yourbrand-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#0d9488"/>
          <stop offset="100%" stopColor="#14b8a6"/>
        </linearGradient>
      </defs>
      
      <g transform="translate(0, 8)">
        <rect x="2" y="8" width="3" height="8" rx="1.5" fill="url(#yourbrand-gradient)"/>
        <rect x="8" y="4" width="3" height="16" rx="1.5" fill="url(#yourbrand-gradient)"/>
        <rect x="14" y="0" width="3" height="24" rx="1.5" fill="url(#yourbrand-gradient)"/>
        <rect x="20" y="4" width="3" height="16" rx="1.5" fill="url(#yourbrand-gradient)"/>
        <rect x="26" y="8" width="3" height="8" rx="1.5" fill="url(#yourbrand-gradient)"/>
      </g>
      
      <text x="38" y="28" fontFamily="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" fontSize="24" fontWeight="700" fill="#0f172a">
        <tspan fill="#0f172a">Your</tspan>
        <tspan fill="url(#yourbrand-gradient)">Brand</tspan>
      </text>
    </svg>);
}
type PaperSize = "A5" | "A4";
interface PaperConfig {
    width: string;
    height: string;
    padding: string;
    fontSize: {
        body: string;
        title: string;
        heading1: string;
        heading2: string;
        heading3: string;
        footer: string;
        code: string;
        table: string;
    };
    logoWidth: string;
    spacing: {
        headerPadding: string;
        headerMargin: string;
        titleMargin: string;
        footerPadding: string;
        footerGap: string;
    };
    lineHeight: string;
    borderWidth: string;
}
const PAPER_CONFIG: Record<PaperSize, PaperConfig> = {
    A5: {
        width: "148mm",
        height: "210mm",
        padding: "12mm 10mm",
        fontSize: {
            body: "9pt",
            title: "13pt",
            heading1: "12pt",
            heading2: "11pt",
            heading3: "10pt",
            footer: "7pt",
            code: "7pt",
            table: "8pt",
        },
        logoWidth: "100px",
        spacing: {
            headerPadding: "6mm",
            headerMargin: "5mm",
            titleMargin: "4mm",
            footerPadding: "5mm",
            footerGap: "10px",
        },
        lineHeight: "1.5",
        borderWidth: "1.5px",
    },
    A4: {
        width: "210mm",
        height: "297mm",
        padding: "20mm 15mm",
        fontSize: {
            body: "11pt",
            title: "16pt",
            heading1: "15pt",
            heading2: "13pt",
            heading3: "12pt",
            footer: "9pt",
            code: "9pt",
            table: "10pt",
        },
        logoWidth: "140px",
        spacing: {
            headerPadding: "12mm",
            headerMargin: "8mm",
            titleMargin: "6mm",
            footerPadding: "8mm",
            footerGap: "16px",
        },
        lineHeight: "1.6",
        borderWidth: "2px",
    },
};
export type PrintableDocumentProps = {
    title: string;
    markdown: string;
    doctorName?: string;
    doctorCrm?: string;
    date?: string;
    pageNumber?: number;
    totalPages?: number;
    paperSize?: PaperSize;
};
let styleIdCounter = 0;
export const PrintableDocument = forwardRef<HTMLDivElement, PrintableDocumentProps>(function PrintableDocument(props, ref) {
    const { title, markdown, doctorName, doctorCrm, date, pageNumber, totalPages, paperSize = "A5", } = props;
    const config = PAPER_CONFIG[paperSize];
    const isA5 = paperSize === "A5";
    const htmlContent = markdownToHtml(markdown);
    const formattedDate = date || new Date().toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
    const styleId = useMemo(() => `pd-${++styleIdCounter}`, []);
    const dynamicStyles = `
      .${styleId} {
        background: white;
        color: #1e293b;
        font-family: "Georgia", "Times New Roman", serif;
        display: flex;
        flex-direction: column;
        box-sizing: border-box;
        position: relative;
      }

      .${styleId}-header {
        display: flex;
        justify-content: center;
        align-items: center;
        border-bottom-style: solid;
        border-bottom-color: #e2e8f0;
      }

      .${styleId}-content {
        flex: 1;
        min-height: 0;
      }

      .${styleId}-title {
        font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
        font-weight: 700;
        color: #0f172a;
        margin-top: 0;
        border-bottom: 1px solid #e2e8f0;
      }

      .${styleId}-body .print-heading {
        font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
        font-weight: 600;
        color: #0f172a;
        margin: ${isA5 ? "0.7em 0 0.3em 0" : "1em 0 0.5em 0"};
      }

      .${styleId}-body .print-heading-1 {
        font-size: ${config.fontSize.heading1};
      }

      .${styleId}-body .print-heading-2 {
        font-size: ${config.fontSize.heading2};
      }

      .${styleId}-body .print-heading-3 {
        font-size: ${config.fontSize.heading3};
      }

      .${styleId}-body .print-heading-4,
      .${styleId}-body .print-heading-5,
      .${styleId}-body .print-heading-6 {
        font-size: ${config.fontSize.body};
      }

      .${styleId}-body .print-paragraph {
        margin: 0 0 ${isA5 ? "0.7em" : "1em"} 0;
        text-align: justify;
      }

      .${styleId}-body .print-list {
        margin: 0 0 ${isA5 ? "0.7em" : "1em"} 0;
        padding-left: ${isA5 ? "1.5em" : "2em"};
      }

      .${styleId}-body .print-list li {
        margin-bottom: ${isA5 ? "0.2em" : "0.3em"};
      }

      .${styleId}-body .print-checklist {
        list-style: none;
        margin: 0 0 ${isA5 ? "0.7em" : "1em"} 0;
        padding-left: 0;
      }

      .${styleId}-body .print-checklist-item {
        display: flex;
        align-items: flex-start;
        gap: ${isA5 ? "5px" : "8px"};
        margin-bottom: ${isA5 ? "0.2em" : "0.3em"};
      }

      .${styleId}-body .print-checklist-item input {
        margin-top: ${isA5 ? "3px" : "4px"};
        width: ${isA5 ? "12px" : "14px"};
        height: ${isA5 ? "12px" : "14px"};
        accent-color: #0d9488;
      }

      .${styleId}-body .print-quote {
        margin: ${isA5 ? "0.7em 0" : "1em 0"};
        padding: ${isA5 ? "0.5em 0.7em" : "0.8em 1em"};
        border-left: ${isA5 ? "2px" : "3px"} solid #0d9488;
        background: #f8fafc;
        font-style: italic;
        color: #475569;
      }

      .${styleId}-body .print-codeblock {
        margin: ${isA5 ? "0.7em 0" : "1em 0"};
        padding: ${isA5 ? "0.5em 0.7em" : "0.8em 1em"};
        background: #f1f5f9;
        border: 1px solid #e2e8f0;
        border-radius: ${isA5 ? "3px" : "4px"};
        font-family: "Consolas", "Monaco", "Courier New", monospace;
        font-size: ${config.fontSize.code};
        white-space: pre-wrap;
        overflow-wrap: break-word;
      }

      .${styleId}-body .print-code {
        font-family: "Consolas", "Monaco", "Courier New", monospace;
        font-size: ${config.fontSize.code};
        background: #f1f5f9;
        padding: 0.1em 0.3em;
        border-radius: 2px;
      }

      .${styleId}-body .print-divider {
        border: none;
        border-top: 1px solid #cbd5e1;
        margin: ${isA5 ? "1em 0" : "1.5em 0"};
      }

      .${styleId}-body .print-table {
        width: 100%;
        border-collapse: collapse;
        margin: ${isA5 ? "0.7em 0" : "1em 0"};
        font-size: ${config.fontSize.table};
      }

      .${styleId}-body .print-table th,
      .${styleId}-body .print-table td {
        border: 1px solid #e2e8f0;
        padding: ${isA5 ? "0.3em 0.5em" : "0.5em 0.8em"};
        text-align: left;
      }

      .${styleId}-body .print-table th {
        background: #f8fafc;
        font-weight: 600;
        font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      }

      .${styleId}-body .print-highlight {
        background: #fef08a;
        padding: 0 0.2em;
      }

      .${styleId}-body .print-link {
        color: #0d9488;
        text-decoration: underline;
      }

      .${styleId}-footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-top: 1px solid #e2e8f0;
        margin-top: auto;
        font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
        color: #64748b;
      }

      .${styleId}-footer-info {
        display: flex;
        align-items: center;
      }

      .${styleId}-doctor {
        font-weight: 600;
        color: #334155;
      }

      .${styleId}-crm {
        color: #64748b;
      }

      .${styleId}-date {
        color: #64748b;
      }

      .${styleId}-page-number {
        color: #94a3b8;
      }

      @media print {
        .${styleId} {
          width: 100%;
          min-height: auto;
          padding: ${isA5 ? "8mm" : "15mm"};
          page-break-inside: avoid;
        }

        .${styleId}-header {
          position: running(header);
        }

        .${styleId}-footer {
          position: running(footer);
        }
      }
    `;
    return (<>
        <style dangerouslySetInnerHTML={{ __html: dynamicStyles }}/>
        <div ref={ref} className={styleId} style={{
            width: config.width,
            minHeight: config.height,
            padding: config.padding,
            fontSize: config.fontSize.body,
            lineHeight: config.lineHeight,
        }}>
          
          <header className={`${styleId}-header`} style={{
            paddingBottom: config.spacing.headerPadding,
            borderBottomWidth: config.borderWidth,
            marginBottom: config.spacing.headerMargin,
        }}>
            <YourBrandLogo style={{ width: config.logoWidth, height: "auto" }}/>
          </header>

          
          <main className={`${styleId}-content`}>
            <h1 className={`${styleId}-title`} style={{
            fontSize: config.fontSize.title,
            marginBottom: config.spacing.titleMargin,
            paddingBottom: isA5 ? "2mm" : "4mm",
        }}>
              {title}
            </h1>
            <div className={`${styleId}-body`} style={{ fontSize: config.fontSize.body }} dangerouslySetInnerHTML={{ __html: htmlContent }}/>
          </main>

          
          <footer className={`${styleId}-footer`} style={{
            paddingTop: config.spacing.footerPadding,
            fontSize: config.fontSize.footer,
            gap: config.spacing.footerGap,
        }}>
            <div className={`${styleId}-footer-info`} style={{ gap: config.spacing.footerGap }}>
              {doctorName && <span className={`${styleId}-doctor`}>{doctorName}</span>}
              {doctorCrm && <span className={`${styleId}-crm`}>CRM {doctorCrm}</span>}
              <span className={`${styleId}-date`}>{formattedDate}</span>
            </div>
            {pageNumber && totalPages && (<div className={`${styleId}-page-number`} style={{ fontSize: isA5 ? "6pt" : "8pt" }}>
                Página {pageNumber} de {totalPages}
              </div>)}
          </footer>
        </div>
      </>);
});
export default PrintableDocument;
