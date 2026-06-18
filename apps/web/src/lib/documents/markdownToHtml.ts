function escapeHtml(text: string): string {
    return String(text ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
function parseInlineMarkdown(text: string): string {
    let result = escapeHtml(text);
    result = result.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="print-link">$1</a>');
    result = result.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    result = result.replace(/~~([^~]+)~~/g, "<del>$1</del>");
    result = result.replace(/==([^=]+)==/g, '<mark class="print-highlight">$1</mark>');
    result = result.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>");
    result = result.replace(/`([^`]+)`/g, '<code class="print-code">$1</code>');
    result = result.replace(/&lt;u&gt;/gi, "<u>");
    result = result.replace(/&lt;\/u&gt;/gi, "</u>");
    return result;
}
export function markdownToHtml(markdown: string): string {
    const normalized = String(markdown ?? "")
        .replace(/\r\n/g, "\n")
        .replace(/\r/g, "\n");
    const lines = normalized.split("\n");
    const htmlParts: string[] = [];
    let i = 0;
    let paragraphBuffer: string[] = [];
    const flushParagraph = () => {
        if (!paragraphBuffer.length)
            return;
        const joined = paragraphBuffer.join(" ").trim();
        paragraphBuffer = [];
        if (!joined)
            return;
        htmlParts.push(`<p class="print-paragraph">${parseInlineMarkdown(joined)}</p>`);
    };
    while (i < lines.length) {
        const line = lines[i] ?? "";
        const trimmed = line.trim();
        if (!trimmed) {
            flushParagraph();
            i++;
            continue;
        }
        const fenceMatch = trimmed.match(/^```(\w+)?$/);
        if (fenceMatch) {
            flushParagraph();
            const language = fenceMatch[1] || "";
            i++;
            const codeLines: string[] = [];
            while (i < lines.length) {
                const l = lines[i] ?? "";
                if (l.trim() === "```")
                    break;
                codeLines.push(l);
                i++;
            }
            if (i < lines.length && lines[i]?.trim() === "```")
                i++;
            const code = escapeHtml(codeLines.join("\n"));
            htmlParts.push(`<pre class="print-codeblock" data-language="${escapeHtml(language)}"><code>${code}</code></pre>`);
            continue;
        }
        if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
            flushParagraph();
            htmlParts.push('<hr class="print-divider" />');
            i++;
            continue;
        }
        const headerMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
        if (headerMatch) {
            flushParagraph();
            const level = headerMatch[1].length;
            const text = headerMatch[2];
            htmlParts.push(`<h${level} class="print-heading print-heading-${level}">${parseInlineMarkdown(text)}</h${level}>`);
            i++;
            continue;
        }
        if (trimmed.startsWith(">")) {
            flushParagraph();
            const quoteLines: string[] = [];
            while (i < lines.length && (lines[i]?.trim().startsWith(">") || false)) {
                const ql = (lines[i] ?? "").replace(/^\s*>\s?/, "");
                quoteLines.push(ql);
                i++;
            }
            const quoteText = quoteLines.join("\n").trim();
            htmlParts.push(`<blockquote class="print-quote">${parseInlineMarkdown(quoteText)}</blockquote>`);
            continue;
        }
        if (/^[-*+]\s+\[[ xX]\]\s+/.test(trimmed)) {
            flushParagraph();
            const checkItems: string[] = [];
            while (i < lines.length) {
                const l = (lines[i] ?? "").trim();
                const m = l.match(/^[-*+]\s+\[([ xX])\]\s+(.+)$/);
                if (!m)
                    break;
                const checked = m[1].toLowerCase() === "x";
                const text = m[2];
                checkItems.push(`<li class="print-checklist-item"><input type="checkbox" ${checked ? "checked" : ""} disabled /><span>${parseInlineMarkdown(text)}</span></li>`);
                i++;
            }
            htmlParts.push(`<ul class="print-checklist">${checkItems.join("")}</ul>`);
            continue;
        }
        const ulMatch = trimmed.match(/^[-*+]\s+(.+)$/);
        if (ulMatch && !/^\[[ xX]\]/.test(ulMatch[1])) {
            flushParagraph();
            const listItems: string[] = [];
            while (i < lines.length) {
                const l = (lines[i] ?? "").trim();
                const m = l.match(/^[-*+]\s+(.+)$/);
                if (!m || /^\[[ xX]\]/.test(m[1]))
                    break;
                listItems.push(`<li>${parseInlineMarkdown(m[1])}</li>`);
                i++;
            }
            htmlParts.push(`<ul class="print-list">${listItems.join("")}</ul>`);
            continue;
        }
        const olMatch = trimmed.match(/^(\d+)\.\s+(.+)$/);
        if (olMatch) {
            flushParagraph();
            const listItems: string[] = [];
            const startNum = parseInt(olMatch[1], 10);
            while (i < lines.length) {
                const l = (lines[i] ?? "").trim();
                const m = l.match(/^\d+\.\s+(.+)$/);
                if (!m)
                    break;
                listItems.push(`<li>${parseInlineMarkdown(m[1])}</li>`);
                i++;
            }
            htmlParts.push(`<ol class="print-list" start="${startNum}">${listItems.join("")}</ol>`);
            continue;
        }
        if (trimmed.includes("|") && (trimmed.match(/\|/g) || []).length >= 2) {
            const nextLine = lines[i + 1]?.trim() || "";
            if (nextLine.includes("|") && /^[\s|:.-]+$/.test(nextLine) && nextLine.includes("---")) {
                flushParagraph();
                const tableRows: string[][] = [];
                const headerCells = parseTableRow(trimmed);
                tableRows.push(headerCells);
                i += 2;
                while (i < lines.length) {
                    const rowLine = (lines[i] ?? "").trim();
                    if (!rowLine.includes("|") || (rowLine.match(/\|/g) || []).length < 2)
                        break;
                    tableRows.push(parseTableRow(rowLine));
                    i++;
                }
                const maxCols = tableRows.reduce((max, row) => Math.max(max, row.length), 0);
                const normalizedRows = tableRows.map((row) => {
                    const padded = [...row];
                    while (padded.length < maxCols)
                        padded.push("");
                    return padded;
                });
                const thead = `<thead><tr>${normalizedRows[0].map((c) => `<th>${parseInlineMarkdown(c)}</th>`).join("")}</tr></thead>`;
                const tbody = normalizedRows.length > 1
                    ? `<tbody>${normalizedRows.slice(1).map((row) => `<tr>${row.map((c) => `<td>${parseInlineMarkdown(c)}</td>`).join("")}</tr>`).join("")}</tbody>`
                    : "";
                htmlParts.push(`<table class="print-table">${thead}${tbody}</table>`);
                continue;
            }
        }
        paragraphBuffer.push(trimmed);
        i++;
    }
    flushParagraph();
    return htmlParts.join("\n");
}
function parseTableRow(line: string): string[] {
    const trimmed = line.trim();
    const noOuter = trimmed.replace(/^\|/, "").replace(/\|$/, "");
    return noOuter.split("|").map((c) => c.trim());
}
export default markdownToHtml;
