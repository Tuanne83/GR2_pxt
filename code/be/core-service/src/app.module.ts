import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AcademicModule } from './academic/academic.module';
import { EssayModule } from './essay/essay.module';
import { PathModule } from './path/path.module';
import { QuizModule } from './quiz/quiz.module';
import { TutorModule } from './tutor/tutor.module';
import { AdminModule } from './admin/admin.module';
import { HealthController } from './health.controller';
import { AuthModule } from './auth/auth.module';
import { NotificationsModule } from './notifications/notifications.module';
import { PrismaModule } from './prisma/prisma.module';

/**
 * Gốc của Core LMS.
 *
 * Các module nghiệp vụ được thêm dần theo `docs/_shared/sprint-roadmap.md`,
 * mỗi module ứng với một nhóm chức năng FC (xem CONVENTIONS.md Mục 4):
 *   auth · academic · classes · topics · outcomes · materials · workspace · config
 */
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // Biến môi trường dùng chung cho cả backend và giao diện, ở code/.env
      envFilePath: ['../../.env'],
    }),
    PrismaModule,
    AuthModule,
    AdminModule,
    AcademicModule,
    TutorModule,
    QuizModule,
    EssayModule,
    PathModule,
    NotificationsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
