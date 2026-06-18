import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUserId } from '../../common/decorators/current-user.decorator';
import { CreateDocumentTemplateDto } from './dto/create-document-template.dto';
import { UpdateDocumentTemplateDto } from './dto/update-document-template.dto';
import { DuplicateDocumentTemplateDto } from './dto/duplicate-document-template.dto';
import { ToggleTemplateActiveDto } from './dto/toggle-template-active.dto';
import { ListDocumentTemplatesUseCase } from '../application/use-cases/list-document-templates.usecase';
import { CreateDocumentTemplateUseCase } from '../application/use-cases/create-document-template.usecase';
import { GetDocumentTemplateByIdUseCase } from '../application/use-cases/get-document-template-by-id.usecase';
import { UpdateDocumentTemplateUseCase } from '../application/use-cases/update-document-template.usecase';
import { DeleteDocumentTemplateUseCase } from '../application/use-cases/delete-document-template.usecase';
import { ToggleTemplateActiveUseCase } from '../application/use-cases/toggle-template-active.usecase';
import { DuplicateDocumentTemplateUseCase } from '../application/use-cases/duplicate-document-template.usecase';
@ApiTags('document-templates')
@ApiBearerAuth()
@Controller('document-templates')
export class DocumentTemplateController {
    constructor(private readonly listDocumentTemplates: ListDocumentTemplatesUseCase, private readonly createDocumentTemplate: CreateDocumentTemplateUseCase, private readonly getDocumentTemplateById: GetDocumentTemplateByIdUseCase, private readonly updateDocumentTemplate: UpdateDocumentTemplateUseCase, private readonly deleteDocumentTemplate: DeleteDocumentTemplateUseCase, private readonly toggleTemplateActive: ToggleTemplateActiveUseCase, private readonly duplicateDocumentTemplate: DuplicateDocumentTemplateUseCase) { }
    @Get()
    @ApiOperation({ summary: 'Listar templates de documentos (por usuário)' })
    async list(
    @CurrentUserId()
    currentUserId: string, 
    @Query('search')
    search?: string, 
    @Query('type')
    type?: 'all' | 'system' | 'custom', 
    @Query('status')
    status?: 'all' | 'active' | 'inactive') {
        return this.listDocumentTemplates.execute({
            userId: currentUserId,
            search: search || null,
            onlyActive: status === 'inactive' ? false : status === 'active' ? true : undefined,
            isSystem: type === 'system' ? true : type === 'custom' ? false : null,
        });
    }
    @Get(':id')
    @ApiOperation({ summary: 'Buscar template por ID' })
    getById(
    @Param('id')
    id: string, 
    @CurrentUserId()
    userId: string) {
        return this.getDocumentTemplateById.execute({ id, userId });
    }
    @Post()
    @ApiOperation({ summary: 'Criar template de documento personalizado' })
    create(
    @CurrentUserId()
    userId: string, 
    @Body()
    dto: CreateDocumentTemplateDto) {
        return this.createDocumentTemplate.execute({
            userId,
            name: dto.name,
            description: dto.description ?? null,
            prompt: dto.prompt,
            isActive: dto.isActive ?? true,
        });
    }
    @Patch(':id')
    @ApiOperation({ summary: 'Atualizar template customizado' })
    async update(
    @Param('id')
    id: string, 
    @CurrentUserId()
    userId: string, 
    @Body()
    dto: UpdateDocumentTemplateDto) {
        return this.updateDocumentTemplate.execute({
            id,
            userId,
            data: dto,
        });
    }
    @Delete(':id')
    @ApiOperation({ summary: 'Deletar template customizado' })
    async delete(
    @Param('id')
    id: string, 
    @CurrentUserId()
    userId: string) {
        return this.deleteDocumentTemplate.execute({
            id,
            userId,
        });
    }
    @Patch(':id/toggle')
    @ApiOperation({ summary: 'Ativar/desativar template' })
    toggle(
    @Param('id')
    id: string, 
    @CurrentUserId()
    userId: string, 
    @Body()
    dto: ToggleTemplateActiveDto) {
        return this.toggleTemplateActive.execute({
            id,
            userId,
            isActive: dto.isActive,
        });
    }
    @Post(':id/duplicate')
    @ApiOperation({ summary: 'Duplicar template' })
    duplicate(
    @Param('id')
    sourceId: string, 
    @CurrentUserId()
    userId: string, 
    @Body()
    dto: DuplicateDocumentTemplateDto) {
        return this.duplicateDocumentTemplate.execute({
            sourceId,
            userId,
            name: dto.name,
        });
    }
}
