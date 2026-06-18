import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import type { NestExpressApplication } from '@nestjs/platform-express';
import * as cookieParser from 'cookie-parser';
import * as bodyParser from 'body-parser';
import { AppModule } from './app.module';
async function bootstrap() {
    const app = await NestFactory.create<NestExpressApplication>(AppModule, {
        bodyParser: true,
        rawBody: true,
    });
    app.use('/api/billing/webhook', bodyParser.raw({ type: 'application/json' }));
    app.use('/api/webhooks/resend', bodyParser.raw({ type: 'application/json' }));
    app.useBodyParser('json', { limit: '10mb' });
    app.useBodyParser('urlencoded', { extended: true, limit: '10mb' });
    app.use(cookieParser());
    const allowedOrigins = process.env.FRONTEND_URL
        ? process.env.FRONTEND_URL.split(',').map(url => url.trim())
        : ['http://localhost:3100'];
    const isProduction = process.env.NODE_ENV === 'production';
    app.enableCors({
        origin: (origin, callback) => {
            if (!origin) {
                return callback(null, true);
            }
            if (allowedOrigins.includes(origin)) {
                callback(null, true);
            }
            else {
                callback(new Error('Not allowed by CORS'));
            }
        },
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: [
            'Content-Type',
            'Authorization',
            'X-Requested-With',
        ],
    });
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: {
            enableImplicitConversion: true,
        },
    }));
    if (!isProduction) {
        const config = new DocumentBuilder()
            .setTitle('YourBrand API')
            .setDescription('API para o sistema YourBrand - Assistente Médico com IA')
            .setVersion('1.0')
            .addBearerAuth()
            .addTag('auth', 'Autenticação e autorização')
            .addTag('users', 'Gerenciamento de usuários')
            .addTag('consultations', 'Consultas e transcrição')
            .addTag('documents', 'Documentos médicos')
            .build();
        const document = SwaggerModule.createDocument(app, config);
        SwaggerModule.setup('docs', app, document);
    }
    const port = process.env.PORT || 3333;
    await app.listen(port);
    console.log(`🚀 YourBrand API running on http://localhost:${port}`);
    console.log(`📚 Swagger docs at http://localhost:${port}/docs`);
}
bootstrap();
