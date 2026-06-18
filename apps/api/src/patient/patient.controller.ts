import { Controller, Get, Post, Patch, Delete, Body, Param, Query, } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PatientService } from './patient.service';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { ListPatientsDto } from './dto/list-patients.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
@ApiTags('patients')
@ApiBearerAuth()
@Controller('patients')
export class PatientController {
    constructor(private readonly patientService: PatientService) { }
    @Post()
    @ApiOperation({ summary: 'Criar novo paciente' })
    create(
    @CurrentUser('id')
    userId: string, 
    @Body()
    dto: CreatePatientDto) {
        return this.patientService.create(userId, dto);
    }
    @Get('search')
    @ApiOperation({ summary: 'Busca rápida de pacientes (modal)' })
    search(
    @CurrentUser('id')
    userId: string, 
    @Query('q')
    q: string) {
        return this.patientService.search(userId, q);
    }
    @Get()
    @ApiOperation({ summary: 'Listar pacientes com filtros e paginação' })
    findAll(
    @CurrentUser('id')
    userId: string, 
    @Query()
    query: ListPatientsDto) {
        return this.patientService.findAll(userId, query);
    }
    @Get(':id')
    @ApiOperation({ summary: 'Detalhes do paciente com resumo IA e consultas' })
    findOne(
    @CurrentUser('id')
    userId: string, 
    @Param('id')
    id: string) {
        return this.patientService.findOne(userId, id);
    }
    @Patch(':id')
    @ApiOperation({ summary: 'Atualizar paciente' })
    update(
    @CurrentUser('id')
    userId: string, 
    @Param('id')
    id: string, 
    @Body()
    dto: UpdatePatientDto) {
        return this.patientService.update(userId, id, dto);
    }
    @Delete(':id')
    @ApiOperation({ summary: 'Remover paciente' })
    remove(
    @CurrentUser('id')
    userId: string, 
    @Param('id')
    id: string) {
        return this.patientService.remove(userId, id);
    }
    @Post(':id/summary')
    @ApiOperation({ summary: 'Forçar regeneração do resumo IA' })
    regenerateSummary(
    @CurrentUser('id')
    userId: string, 
    @Param('id')
    id: string) {
        return this.patientService.generateSummary(id, userId);
    }
}
