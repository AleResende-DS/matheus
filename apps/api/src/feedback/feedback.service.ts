import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateFeedbackDto } from './dto/create-feedback.dto';
@Injectable()
export class FeedbackService {
    constructor(private prisma: PrismaService) { }
    async create(userId: string, dto: CreateFeedbackDto) {
        return this.prisma.$transaction(async (tx) => {
            await this.prisma.assertUserWritable(tx, userId);
            return tx.userFeedback.create({
                data: { userId, type: dto.type, content: dto.content },
            });
        });
    }
}
