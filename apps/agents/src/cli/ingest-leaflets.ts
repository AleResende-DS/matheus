import * as path from 'path';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { IngestLeafletUseCase } from '../application/use-cases/ingest-leaflet.usecase';
import { listFilesRecursively, loadLeafletTextFromFile } from '../infrastructure/ingestion/leaflet-file-loader';
type ArgMap = Record<string, string | boolean | undefined>;
async function main() {
    const args = parseArgs(process.argv.slice(2));
    const inputDir = String(args.inputDir || args.dir || '');
    if (!inputDir) {
        console.error('Usage: ts-node src/cli/ingest-leaflets.ts --inputDir=./leaflets');
        process.exit(1);
    }
    const absInputDir = path.resolve(process.cwd(), inputDir);
    const source = String(args.source || 'manual-upload');
    const language = String(args.language || 'pt-BR');
    const dryRun = Boolean(args.dryRun || false);
    const app = await NestFactory.createApplicationContext(AppModule, {
        logger: ['log', 'warn', 'error'],
    });
    try {
        const ingest = app.get(IngestLeafletUseCase);
        const files = (await listFilesRecursively(absInputDir)).filter((f) => {
            const ext = path.extname(f).toLowerCase();
            return ['.pdf', '.txt', '.md', '.json', '.html'].includes(ext);
        });
        console.log(`Found ${files.length} files under ${absInputDir}`);
        for (const filePath of files) {
            const relative = path.relative(absInputDir, filePath);
            const externalId = `file:${relative}`;
            const title = path.basename(filePath);
            const drugName = path.parse(filePath).name;
            const { text, metadata } = await loadLeafletTextFromFile(filePath);
            if (!text) {
                console.warn(`Skipping empty file: ${relative}`);
                continue;
            }
            if (dryRun) {
                console.log(`[dryRun] Would ingest: ${externalId} (${metadata.sizeBytes} bytes)`);
                continue;
            }
            const result = await ingest.execute({
                externalId,
                title,
                drugName,
                source,
                language,
                content: text,
                metadata: {
                    ...metadata,
                    relativePath: relative,
                },
            });
            console.log(`Ingested ${externalId}: documentId=${result.documentId}, chunks=${result.chunksIngested}`);
        }
    }
    finally {
        await app.close();
    }
}
function parseArgs(argv: string[]): ArgMap {
    const out: ArgMap = {};
    for (const arg of argv) {
        if (!arg.startsWith('--'))
            continue;
        const raw = arg.slice(2);
        const [key, ...rest] = raw.split('=');
        const value = rest.join('=');
        out[key] = value === '' ? true : value || true;
    }
    return out;
}
main();
