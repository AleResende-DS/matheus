import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsArray, IsObject, IsOptional, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
class DocumentDto {
    @IsString()
    type: string;
    @IsString()
    markdown: string;
}
class ContextDto {
    @IsString()
    consultationContext: string;
    @IsOptional()
    @IsString()
    relevantInfo: string | null;
    @IsOptional()
    documentAlerts: unknown;
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => DocumentDto)
    documents: DocumentDto[];
}
class MessageDto {
    @IsString()
    role: string;
    @IsString()
    content: string;
}
export class ChatCompletionDto {
    @ApiProperty()
    @IsString()
    consultationId: string;
    @ApiProperty()
    @IsString()
    userId: string;
    @ApiProperty()
    @IsString()
    message: string;
    @ApiProperty({ type: [MessageDto] })
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => MessageDto)
    history: MessageDto[];
    @ApiProperty()
    @IsObject()
    @ValidateNested()
    @Type(() => ContextDto)
    context: ContextDto;
}
