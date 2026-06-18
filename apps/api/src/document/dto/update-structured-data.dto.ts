import { IsNotEmpty, IsObject } from 'class-validator';
export class UpdateStructuredDataDto {
    @IsObject()
    @IsNotEmpty()
    structuredData!: Record<string, unknown>;
}
