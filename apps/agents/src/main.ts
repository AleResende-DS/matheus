import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
async function bootstrap() {
    const app = await NestFactory.create<NestExpressApplication>(AppModule);
    app.useBodyParser('json', { limit: '100mb' });
    app.useBodyParser('urlencoded', { extended: true, limit: '100mb' });
    app.setGlobalPrefix('v1');
    app.useGlobalPipes(new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: {
            enableImplicitConversion: true,
        },
    }));
    const config = new DocumentBuilder()
        .setTitle('YourBrand Agents')
        .setDescription('Serviço interno de agentes (IA) do YourBrand')
        .setVersion('1.0')
        .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('docs', app, document);
    const port = process.env.PORT || 3344;
    await app.listen(port);
    console.log(`🤖 YourBrand Agents running on http://localhost:${port}/v1`);
}
bootstrap();
