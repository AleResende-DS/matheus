import * as path from 'path';
import { promises as fs } from 'fs';
import pdfParse from 'pdf-parse';
export interface LeafletFileLoadResult {
    text: string;
    metadata: {
        fileName: string;
        extension: string;
        sizeBytes: number;
    };
}
export async function loadLeafletTextFromFile(filePath: string): Promise<LeafletFileLoadResult> {
    const stat = await fs.stat(filePath);
    const fileName = path.basename(filePath);
    const extension = path.extname(fileName).toLowerCase();
    if (extension === '.pdf') {
        const buffer = await fs.readFile(filePath);
        const parsed = await pdfParse(buffer);
        return {
            text: normalizeText(parsed.text || ''),
            metadata: {
                fileName,
                extension,
                sizeBytes: stat.size,
            },
        };
    }
    if (extension === '.json') {
        const raw = await fs.readFile(filePath, 'utf8');
        const parsed = JSON.parse(raw) as any;
        const text = String(parsed.text || parsed.content || parsed.body || '');
        return {
            text: normalizeText(text),
            metadata: {
                fileName,
                extension,
                sizeBytes: stat.size,
            },
        };
    }
    const text = await fs.readFile(filePath, 'utf8');
    return {
        text: normalizeText(text),
        metadata: {
            fileName,
            extension,
            sizeBytes: stat.size,
        },
    };
}
export async function listFilesRecursively(dirPath: string): Promise<string[]> {
    const entries = await fs.readdir(dirPath, { withFileTypes: true });
    const files: string[] = [];
    for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name);
        if (entry.isDirectory()) {
            files.push(...(await listFilesRecursively(fullPath)));
        }
        else if (entry.isFile()) {
            files.push(fullPath);
        }
    }
    return files;
}
function normalizeText(input: string): string {
    return input
        .replace(/\r\n/g, '\n')
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .replace(/[ \t]{2,}/g, ' ')
        .trim();
}
