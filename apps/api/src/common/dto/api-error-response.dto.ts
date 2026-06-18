import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
class ApiErrorInnerDto {
    @ApiProperty({ example: 'BAD_REQUEST' })
    code: string;
    @ApiPropertyOptional({
        description: 'Detalhes adicionais do erro (ex.: lista de validações). Pode variar por endpoint.',
    })
    details?: unknown;
}
export class ApiErrorResponseDto {
    @ApiProperty({ example: false })
    success: false;
    @ApiProperty({ example: 'Requisição inválida' })
    message: string;
    @ApiProperty({ example: 400 })
    statusCode: number;
    @ApiProperty({ example: '2026-01-08T12:00:00.000Z' })
    timestamp: string;
    @ApiProperty({ example: '/api/auth/register' })
    path: string;
    @ApiProperty({ type: ApiErrorInnerDto })
    error: ApiErrorInnerDto;
}
