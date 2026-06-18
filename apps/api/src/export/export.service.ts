import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
@Injectable()
export class ExportService {
    private readonly logger = new Logger(ExportService.name);
    constructor(private prisma: PrismaService) { }
    private toCsv(rows: string[][]) {
        const escape = (value: string) => {
            const needsQuote = /[",\n]/.test(value);
            const escaped = value.replace(/"/g, '""');
            return needsQuote ? `"${escaped}"` : escaped;
        };
        return rows.map((r) => r.map(escape).join(',')).join('\n');
    }
    async exportConsultationsCsv(userId: string, start?: Date, end?: Date) {
        this.logger.log(`AUDIT: Data export requested by user=${userId} range=[${start?.toISOString() ?? '*'}, ${end?.toISOString() ?? '*'}]`);
        const where: any = { doctorId: userId };
        if (start || end) {
            where.createdAt = {};
            if (start && !Number.isNaN(start.getTime()))
                where.createdAt.gte = start;
            if (end && !Number.isNaN(end.getTime()))
                where.createdAt.lte = end;
        }
        const consultations = await this.prisma.consultation.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            select: {
                id: true,
                createdAt: true,
                startedAt: true,
                completedAt: true,
                audioSecondsTotal: true,
                _count: { select: { documents: true } },
            },
        });
        const headers = ['ID', 'Criado em', 'Iniciado em', 'Finalizado em', 'Segundos de áudio', 'Documentos'];
        const rows = consultations.map((c) => [
            c.id,
            c.createdAt.toISOString(),
            c.startedAt ? c.startedAt.toISOString() : '',
            c.completedAt ? c.completedAt.toISOString() : '',
            String(c.audioSecondsTotal),
            String(c._count.documents),
        ]);
        const csv = this.toCsv([headers, ...rows]);
        return { filename: 'consultations.csv', csv };
    }
}
