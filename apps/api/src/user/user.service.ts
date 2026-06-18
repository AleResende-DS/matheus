import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import * as bcrypt from 'bcrypt';
import { StorageService } from '../storage/storage.service';
@Injectable()
export class UserService {
    private readonly adminEmails: string[];
    constructor(private prisma: PrismaService, private storageService: StorageService, configService: ConfigService) {
        const raw = configService.get<string>('ADMIN_ALLOWED_EMAILS', '');
        this.adminEmails = raw.split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
    }
    async getProfile(userId: string) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                name: true,
                email: true,
                image: true,
                phone: true,
                gender: true,
                crm: true,
                rqe: true,
                specialty: true,
                subSpecialty: true,
                photo: true,
                isActive: true,
                createdAt: true,
                clinicName: true,
                address: true,
                addressNumber: true,
                neighborhood: true,
                city: true,
                state: true,
                zipCode: true,
                deletionRequestedAt: true,
                deletionScheduledAt: true,
            },
        });
        if (!user) {
            throw new NotFoundException('Usuário não encontrado');
        }
        let photoUrl: string | undefined;
        if (user.photo) {
            if (user.photo.startsWith('http://') || user.photo.startsWith('https://')) {
                photoUrl = user.photo;
            }
            else {
                try {
                    photoUrl = await this.storageService.getSignedUrl(user.photo);
                }
                catch {
                }
            }
        }
        if (!photoUrl && user.image) {
            if (user.image.startsWith('http://') || user.image.startsWith('https://')) {
                photoUrl = user.image;
            }
        }
        return { ...user, photoUrl };
    }
    async updateProfile(userId: string, dto: UpdateUserDto) {
        await this.prisma.fencedWrite(userId, (tx) => tx.user.update({
            where: { id: userId },
            data: {
                name: dto.name,
                phone: dto.phone,
                gender: dto.gender as 'DR' | 'DRA' | undefined,
                crm: dto.crm,
                rqe: dto.rqe,
                specialty: dto.specialty,
                subSpecialty: dto.subSpecialty,
                clinicName: dto.clinicName,
                address: dto.address,
                addressNumber: dto.addressNumber,
                neighborhood: dto.neighborhood,
                city: dto.city,
                state: dto.state,
                zipCode: dto.zipCode,
            },
        }));
        return this.prisma.user.findUniqueOrThrow({
            where: { id: userId },
            select: {
                id: true,
                name: true,
                email: true,
                phone: true,
                gender: true,
                crm: true,
                rqe: true,
                specialty: true,
                subSpecialty: true,
                clinicName: true,
                address: true,
                addressNumber: true,
                neighborhood: true,
                city: true,
                state: true,
                zipCode: true,
                updatedAt: true,
            },
        });
    }
    async updatePhoto(userId: string, file: any) {
        if (!file) {
            throw new BadRequestException('Envie um arquivo de imagem.');
        }
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                photo: true,
                anonymizedAt: true,
                finalizationStartedAt: true,
                deletionScheduledAt: true,
            },
        });
        if (!user) {
            throw new NotFoundException('Usuário não encontrado');
        }
        const isPastCutoff = !!user.deletionScheduledAt &&
            user.deletionScheduledAt.getTime() <= Date.now();
        if (user.anonymizedAt || user.finalizationStartedAt || isPastCutoff) {
            throw new NotFoundException('Conta indisponível para edição (anonimizada, em finalização ou prazo expirado)');
        }
        const key = await this.storageService.uploadFile(file.buffer, userId, 'user-photos', file.originalname, file.mimetype);
        if (user.photo && user.photo !== key) {
            try {
                await this.storageService.deleteFile(user.photo);
            }
            catch {
            }
        }
        try {
            await this.prisma.fencedWrite(userId, (tx) => tx.user.update({
                where: { id: userId },
                data: { photo: key },
            }));
        }
        catch (err) {
            try {
                await this.storageService.deleteFile(key);
            }
            catch {
            }
            throw err;
        }
        const url = await this.storageService.getSignedUrl(key);
        return { key, url };
    }
    async changePassword(userId: string, dto: ChangePasswordDto) {
        const account = await this.prisma.account.findFirst({
            where: {
                userId,
                providerId: 'credential',
            },
        });
        if (!account || !account.password) {
            throw new BadRequestException('Usuário não possui senha definida. Use login social para acessar.');
        }
        const passwordMatch = await bcrypt.compare(dto.currentPassword, account.password);
        if (!passwordMatch) {
            throw new BadRequestException('Senha atual incorreta');
        }
        const newPasswordHash = await bcrypt.hash(dto.newPassword, 10);
        await this.prisma.fencedWrite(userId, (tx) => tx.account.update({
            where: { id: account.id },
            data: { password: newPasswordHash },
        }));
        return { message: 'Senha alterada com sucesso' };
    }
    isAdmin(email: string): boolean {
        return this.adminEmails.includes(email.toLowerCase());
    }
}
