import { IsEnum, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { FeedbackType } from '@prisma/client';
export class CreateFeedbackDto {
    @ApiProperty({ enum: FeedbackType })
    @IsEnum(FeedbackType)
    type: FeedbackType;
    @ApiProperty({ description: 'Feedback text', maxLength: 5000 })
    @IsString()
    @IsNotEmpty()
    @MaxLength(5000)
    content: string;
}
