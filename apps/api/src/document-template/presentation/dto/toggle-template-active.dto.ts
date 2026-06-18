import { IsBoolean } from 'class-validator';
export class ToggleTemplateActiveDto {
    @IsBoolean()
    isActive!: boolean;
}
