import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ExportService } from './export.service';
import { CurrentUserId } from '../common/decorators/current-user.decorator';
@ApiTags('export')
@ApiBearerAuth()
@Controller('export')
export class ExportController {
    constructor(private readonly exportService: ExportService) { }
    @Get('consultations/csv')
    @ApiOperation({ summary: 'Exportar consultas por período em CSV' })
    exportConsultationsCsv(
    @CurrentUserId()
    userId: string, 
    @Query('start')
    start?: string, 
    @Query('end')
    end?: string) {
        const startDate = start && !Number.isNaN(Date.parse(start)) ? new Date(start) : undefined;
        const endDate = end && !Number.isNaN(Date.parse(end)) ? new Date(end) : undefined;
        return this.exportService.exportConsultationsCsv(userId, startDate, endDate);
    }
}
