import { spawn } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { DeleteObjectsCommand, ListObjectsV2Command, PutObjectCommand, S3Client, } from '@aws-sdk/client-s3';
function env(name: string): string | undefined {
    const v = process.env[name];
    return v && v.trim() ? v : undefined;
}
function parseIntEnv(name: string, defaultValue: number): number {
    const raw = env(name);
    const parsed = raw ? Number(raw) : defaultValue;
    if (!Number.isFinite(parsed))
        return defaultValue;
    return Math.max(0, Math.floor(parsed));
}
function timestamp() {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}
async function runPgDump(params: {
    pgDumpPath: string;
    databaseUrl: string;
    outFile: string;
}) {
    await new Promise<void>((resolve, reject) => {
        const args = [
            '--dbname',
            params.databaseUrl,
            '--no-owner',
            '--no-acl',
            '-Fc',
            '-f',
            params.outFile,
        ];
        const child = spawn(params.pgDumpPath, args, {
            stdio: 'inherit',
            env: process.env,
        });
        child.on('error', reject);
        child.on('exit', (code) => {
            if (code === 0)
                resolve();
            else
                reject(new Error(`pg_dump exited with code ${code}`));
        });
    });
}
function createS3Client(): S3Client {
    const endpoint = env('B2_ENDPOINT');
    const accessKeyId = env('B2_ACCESS_KEY_ID');
    const secretAccessKey = env('B2_SECRET_ACCESS_KEY');
    if (!endpoint || !accessKeyId || !secretAccessKey) {
        throw new Error('B2 storage not configured. Set B2_ENDPOINT, B2_ACCESS_KEY_ID, B2_SECRET_ACCESS_KEY.');
    }
    return new S3Client({
        endpoint,
        region: 'us-west-000',
        credentials: { accessKeyId, secretAccessKey },
    });
}
async function main() {
    const enabled = (env('BACKUP_ENABLED') || 'false').toLowerCase() === 'true';
    if (!enabled) {
        console.log('[db-backup] BACKUP_ENABLED=false, skipping.');
        return;
    }
    const databaseUrl = env('DATABASE_URL');
    if (!databaseUrl) {
        throw new Error('DATABASE_URL is required.');
    }
    const bucket = env('B2_BUCKET_NAME') || 'yourbrand';
    const prefix = env('BACKUP_B2_PREFIX') || 'backups/postgres';
    const retentionDays = parseIntEnv('BACKUP_RETENTION_DAYS', 14);
    const pgDumpPath = env('BACKUP_PG_DUMP_PATH') || 'pg_dump';
    const fileName = `yourbrand-${timestamp()}.dump`;
    const outFile = path.join(os.tmpdir(), fileName);
    console.log(`[db-backup] Running pg_dump to ${outFile}...`);
    await runPgDump({ pgDumpPath, databaseUrl, outFile });
    const size = fs.statSync(outFile).size;
    console.log(`[db-backup] Dump created (${size} bytes). Uploading...`);
    const s3 = createS3Client();
    const key = `${prefix.replace(/\/+$/, '')}/${fileName}`;
    await s3.send(new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: fs.createReadStream(outFile),
        ContentType: 'application/octet-stream',
    }));
    console.log(`[db-backup] Uploaded to s3://${bucket}/${key}`);
    if (retentionDays > 0) {
        const cutoff = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000);
        console.log(`[db-backup] Rotating backups older than ${retentionDays} days (cutoff=${cutoff.toISOString()})...`);
        const list = await s3.send(new ListObjectsV2Command({
            Bucket: bucket,
            Prefix: `${prefix.replace(/\/+$/, '')}/`,
        }));
        const toDelete = (list.Contents || [])
            .filter((o) => o.Key && o.LastModified && o.LastModified < cutoff)
            .map((o) => ({ Key: o.Key! }));
        if (toDelete.length > 0) {
            await s3.send(new DeleteObjectsCommand({
                Bucket: bucket,
                Delete: { Objects: toDelete, Quiet: true },
            }));
            console.log(`[db-backup] Deleted ${toDelete.length} old backup(s).`);
        }
        else {
            console.log('[db-backup] No old backups to delete.');
        }
    }
    try {
        fs.unlinkSync(outFile);
    }
    catch {
    }
}
main().catch((err) => {
    console.error(`[db-backup] Failed: ${String(err?.message || err)}`);
    process.exitCode = 1;
});
