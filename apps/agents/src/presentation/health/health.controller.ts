import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
@ApiTags('health')
@Controller('health')
export class HealthController {
    @Get()
    @ApiOperation({ summary: 'Healthcheck básico' })
    getHealth() {
        return {
            status: 'ok',
            timestamp: new Date().toISOString(),
            service: 'yourbrand-agents',
        };
    }
    @Get('ready')
    @ApiOperation({ summary: 'Readiness check' })
    getReadiness() {
        return {
            status: 'ready',
            timestamp: new Date().toISOString(),
            service: 'yourbrand-agents',
        };
    }
}
