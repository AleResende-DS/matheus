import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator';
@ApiTags('health')
@Controller('health')
@Public()
export class HealthController {
    @Get()
    @ApiOperation({ summary: 'Healthcheck básico' })
    getHealth() {
        return {
            status: 'ok',
            timestamp: new Date().toISOString(),
            service: 'yourbrand-api',
        };
    }
    @Get('ready')
    @ApiOperation({ summary: 'Readiness check - verifica se a aplicação está pronta para receber tráfego' })
    getReadiness() {
        return {
            status: 'ready',
            timestamp: new Date().toISOString(),
            service: 'yourbrand-api',
        };
    }
}
