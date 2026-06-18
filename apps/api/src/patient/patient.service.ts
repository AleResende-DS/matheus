import { Injectable, NotFoundException, ConflictException, Logger, } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AgentsClient } from '../ai/agents.client';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { ListPatientsDto } from './dto/list-patients.dto';
@Injectable()
export class PatientService {
    private readonly logger = new Logger(PatientService.name);
    constructor(private prisma: PrismaService, private readonly agentsClient: AgentsClient) { }
    async create(userId: string, dto: CreatePatientDto) {
        if (dto.cpf) {
            const existing = await this.prisma.patient.findUnique({
                where: { userId_cpf: { userId, cpf: dto.cpf } },
            });
            if (existing) {
                throw new ConflictException('Já existe um paciente com este CPF.');
            }
        }
        return this.prisma.$transaction(async (tx) => {
            await this.prisma.assertUserWritable(tx, userId);
            return tx.patient.create({
                data: {
                    userId,
                    name: dto.name,
                    cpf: dto.cpf || null,
                    birthDate: dto.birthDate
                        ? new Date(`${dto.birthDate}T12:00:00`)
                        : null,
                    email: dto.email || null,
                    phone: dto.phone || null,
                    zipCode: dto.zipCode || null,
                    street: dto.street || null,
                    number: dto.number || null,
                    complement: dto.complement || null,
                    neighborhood: dto.neighborhood || null,
                    city: dto.city || null,
                    state: dto.state || null,
                    medicalData: dto.medicalData || Prisma.JsonNull,
                },
            });
        });
    }
    async findAll(userId: string, query: ListPatientsDto) {
        const { page = 1, pageSize = 25, search } = query;
        const where: Prisma.PatientWhereInput = { userId };
        if (search) {
            const cleanSearch = search.replace(/\D/g, '');
            const isNumeric = cleanSearch.length >= 3;
            where.OR = [
                { name: { contains: search, mode: 'insensitive' } },
                ...(isNumeric ? [{ cpf: { startsWith: cleanSearch } }] : []),
            ];
        }
        const [data, total] = await Promise.all([
            this.prisma.patient.findMany({
                where,
                orderBy: { name: 'asc' },
                skip: (page - 1) * pageSize,
                take: pageSize,
                select: {
                    id: true,
                    name: true,
                    cpf: true,
                    birthDate: true,
                    phone: true,
                    createdAt: true,
                    _count: { select: { consultations: true } },
                },
            }),
            this.prisma.patient.count({ where }),
        ]);
        return {
            data,
            total,
            page,
            pageSize,
            totalPages: Math.ceil(total / pageSize),
        };
    }
    async findOne(userId: string, id: string) {
        const patient = await this.prisma.patient.findFirst({
            where: { id, userId },
            include: {
                consultations: {
                    orderBy: { createdAt: 'desc' },
                    take: 20,
                    select: {
                        id: true,
                        title: true,
                        createdAt: true,
                        completedAt: true,
                        _count: { select: { documents: true } },
                    },
                },
            },
        });
        if (!patient) {
            throw new NotFoundException('Paciente não encontrado.');
        }
        await this.maybeRegenerateSummary(patient);
        return this.prisma.patient.findFirst({
            where: { id, userId },
            include: {
                consultations: {
                    orderBy: { createdAt: 'desc' },
                    take: 20,
                    select: {
                        id: true,
                        title: true,
                        createdAt: true,
                        completedAt: true,
                        _count: { select: { documents: true } },
                    },
                },
            },
        });
    }
    async search(userId: string, q: string) {
        if (!q || q.trim().length === 0)
            return [];
        const cleanSearch = q.replace(/\D/g, '');
        const isNumeric = cleanSearch.length >= 3;
        return this.prisma.patient.findMany({
            where: {
                userId,
                OR: [
                    { name: { contains: q, mode: 'insensitive' } },
                    ...(isNumeric ? [{ cpf: { startsWith: cleanSearch } }] : []),
                ],
            },
            select: {
                id: true,
                name: true,
                cpf: true,
                birthDate: true,
            },
            take: 10,
            orderBy: { name: 'asc' },
        });
    }
    async update(userId: string, id: string, dto: UpdatePatientDto) {
        return this.prisma.$transaction(async (tx) => {
            await this.prisma.assertUserWritable(tx, userId);
            const patient = await tx.patient.findFirst({
                where: { id, userId },
            });
            if (!patient) {
                throw new NotFoundException('Paciente não encontrado.');
            }
            if (dto.cpf && dto.cpf !== patient.cpf) {
                const existing = await tx.patient.findUnique({
                    where: { userId_cpf: { userId, cpf: dto.cpf } },
                });
                if (existing && existing.id !== id) {
                    throw new ConflictException('Já existe um paciente com este CPF.');
                }
            }
            const data: Prisma.PatientUpdateInput = {};
            if (dto.name !== undefined)
                data.name = dto.name;
            if (dto.cpf !== undefined)
                data.cpf = dto.cpf || null;
            if (dto.birthDate !== undefined)
                data.birthDate = dto.birthDate ? new Date(`${dto.birthDate}T12:00:00`) : null;
            if (dto.email !== undefined)
                data.email = dto.email || null;
            if (dto.phone !== undefined)
                data.phone = dto.phone || null;
            if (dto.zipCode !== undefined)
                data.zipCode = dto.zipCode || null;
            if (dto.street !== undefined)
                data.street = dto.street || null;
            if (dto.number !== undefined)
                data.number = dto.number || null;
            if (dto.complement !== undefined)
                data.complement = dto.complement || null;
            if (dto.neighborhood !== undefined)
                data.neighborhood = dto.neighborhood || null;
            if (dto.city !== undefined)
                data.city = dto.city || null;
            if (dto.state !== undefined)
                data.state = dto.state || null;
            if (dto.medicalData !== undefined)
                data.medicalData = dto.medicalData || Prisma.JsonNull;
            return tx.patient.update({
                where: { id },
                data,
            });
        });
    }
    async remove(userId: string, id: string) {
        const patient = await this.prisma.patient.findFirst({
            where: { id, userId },
        });
        if (!patient) {
            throw new NotFoundException('Paciente não encontrado.');
        }
        await this.prisma.$transaction(async (tx) => {
            await this.prisma.assertUserWritable(tx, userId);
            await tx.consultation.updateMany({
                where: { patientId: id },
                data: { patientId: null },
            });
            await tx.patient.delete({ where: { id } });
        });
    }
    async linkToConsultation(userId: string, consultationId: string, patientId: string | null) {
        const consultation = await this.prisma.consultation.findFirst({
            where: { id: consultationId, doctorId: userId },
        });
        if (!consultation) {
            throw new NotFoundException('Consulta não encontrada.');
        }
        if (patientId) {
            const patient = await this.prisma.patient.findFirst({
                where: { id: patientId, userId },
            });
            if (!patient) {
                throw new NotFoundException('Paciente não encontrado.');
            }
        }
        return this.prisma.fencedWrite(userId, (tx) => tx.consultation.update({
            where: { id: consultationId },
            data: { patientId },
        }));
    }
    private async maybeRegenerateSummary(patient: any) {
        const latestConsultation = await this.prisma.consultation.findFirst({
            where: { patientId: patient.id, completedAt: { not: null } },
            orderBy: { completedAt: 'desc' },
            select: { completedAt: true },
        });
        if (!latestConsultation?.completedAt)
            return;
        const needsUpdate = !patient.aiSummary ||
            !patient.aiSummaryUpdatedAt ||
            latestConsultation.completedAt > patient.aiSummaryUpdatedAt;
        if (!needsUpdate)
            return;
        try {
            await this.generateSummary(patient.id, patient.userId);
        }
        catch (error) {
            this.logger.error(`Failed to generate AI summary for patient ${patient.id}`, error);
        }
    }
    async generateSummary(patientId: string, userId: string) {
        const patient = await this.prisma.patient.findFirst({
            where: { id: patientId, userId },
        });
        if (!patient)
            throw new NotFoundException('Paciente não encontrado.');
        const consultations = await this.prisma.consultation.findMany({
            where: { patientId, completedAt: { not: null } },
            orderBy: { completedAt: 'desc' },
            take: 10,
            select: {
                title: true,
                transcriptionText: true,
                completedAt: true,
            },
        });
        if (consultations.length === 0) {
            return null;
        }
        const age = patient.birthDate
            ? Math.floor((Date.now() - new Date(patient.birthDate).getTime()) / (365.25 * 24 * 60 * 60 * 1000))
            : null;
        const medicalData = (patient.medicalData as Record<string, any>) || {};
        const patientInfo = `**Paciente:** ${patient.name}${age ? ` (${age} anos)` : ''}
**Gênero biológico:** ${medicalData.biologicalGender || 'Não informado'}
**Tipo sanguíneo:** ${medicalData.bloodType || 'Não informado'}
**Alergias:** ${(medicalData.allergies || []).join(', ') || 'Nenhuma registrada'}
**Medicamentos em uso:** ${(medicalData.activeMedications || []).join(', ') || 'Nenhum registrado'}
**Diagnósticos ativos:** ${(medicalData.activeDiagnoses || []).join(', ') || 'Nenhum registrado'}
**Histórico pessoal:** ${(medicalData.personalHistory || []).join(', ') || 'Nenhum registrado'}
**Histórico familiar:** ${(medicalData.familyHistory || []).join(', ') || 'Nenhum registrado'}
**Histórico cirúrgico:** ${(medicalData.surgicalHistory || []).join(', ') || 'Nenhum registrado'}`;
        const consultationsContext = consultations
            .map((c) => {
            const date = c.completedAt ? new Date(c.completedAt).toLocaleDateString('pt-BR') : 'N/A';
            return `### Consulta: ${c.title || 'Sem título'} (${date})\n${c.transcriptionText || 'Sem transcrição'}`;
        })
            .join('\n\n');
        const result = await this.agentsClient.generatePatientSummary({ patientInfo, consultationsContext }, { userId });
        const summary = result.summary || '';
        await this.prisma.fencedWrite(userId, (tx) => tx.patient.update({
            where: { id: patientId },
            data: {
                aiSummary: summary,
                aiSummaryUpdatedAt: new Date(),
            },
        }));
        return summary;
    }
    async applyMedicalDataOperations(patientId: string, operations: Array<{
        field: 'allergies' | 'familyHistory' | 'personalHistory' | 'activeMedications' | 'activeDiagnoses' | 'surgicalHistory';
        action: 'add' | 'remove';
        value: string;
    }>): Promise<void> {
        if (operations.length === 0)
            return;
        const patient = await this.prisma.patient.findUnique({
            where: { id: patientId },
            select: { userId: true, medicalData: true },
        });
        if (!patient)
            return;
        const current = (patient.medicalData as Record<string, unknown>) ?? {};
        const updated = { ...current };
        const normalize = (v: string) => v.toLowerCase().trim();
        for (const op of operations) {
            const arr: string[] = Array.isArray(updated[op.field])
                ? [...(updated[op.field] as string[])]
                : [];
            if (op.action === 'add') {
                if (!arr.some((item) => normalize(item) === normalize(op.value))) {
                    arr.push(op.value);
                }
            }
            else if (op.action === 'remove') {
                const idx = arr.findIndex((item) => normalize(item) === normalize(op.value));
                if (idx !== -1)
                    arr.splice(idx, 1);
            }
            updated[op.field] = arr;
        }
        await this.prisma.fencedWrite(patient.userId, (tx) => tx.patient.update({
            where: { id: patientId },
            data: { medicalData: updated as any },
        }));
    }
}
