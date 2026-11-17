import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { AppExceptionFilter } from './common/app-exception.filter';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api');

  // Loại bỏ trường không khai trong DTO và chặn luôn nếu client gửi thừa —
  // giúp hợp đồng giữa giao diện và backend không trôi âm thầm.
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );

  app.useGlobalFilters(new AppExceptionFilter());

  app.enableCors({ origin: process.env.VITE_API_BASE_URL ? true : 'http://localhost:5173' });

  // Đặc tả OpenAPI là nguồn sinh kiểu dữ liệu cho fe/src/api — đây là cách
  // hai bên giữ đúng hợp đồng mà không phải rà soát tay.
  const openapi = new DocumentBuilder()
    .setTitle('GR2 Core LMS')
    .setDescription('Xác thực, học vụ, lớp học phần, kho tài liệu, chuẩn đầu ra, cấu hình')
    .setVersion('0.1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, openapi));

  const port = Number(process.env.CORE_PORT ?? 3000);
  await app.listen(port);
  new Logger('Bootstrap').log(`Core LMS đang chạy tại http://localhost:${port}/api`);
}

void bootstrap();
