import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
@Injectable()
export class DocumentService {
    private readonly logger = new Logger(DocumentService.name);
    constructor(private prisma: PrismaService) { }
    async getByConsultation(consultationId: string) {
        return this.prisma.document.findMany({
            where: { consultationId },
            orderBy: { createdAt: 'desc' },
        });
    }
    async getDownloadUrl(documentId: string): Promise<string> {
        const document = await this.prisma.document.findUnique({
            where: { id: documentId },
        });
        if (!document) {
            throw new NotFoundException('Documento não encontrado');
        }
        throw new BadRequestException('Documentos são impressos via modal frontend. Use o botão "Gerar PDF" na página da consulta.');
    }
    async deleteDocument(documentId: string) {
        await this.prisma.document.delete({ where: { id: documentId } });
        return { message: 'Documento deletado com sucesso' };
    }
}
