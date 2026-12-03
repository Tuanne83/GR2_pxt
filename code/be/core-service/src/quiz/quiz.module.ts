import { Module } from '@nestjs/common';
import { AcademicModule } from '../academic/academic.module';
import { AuthModule } from '../auth/auth.module';
import { QuizController } from './quiz.controller';
import { QuizAttemptController } from './quiz-attempt.controller';
import { QuizService } from './quiz.service';
@Module({imports:[AcademicModule,AuthModule],controllers:[QuizController,QuizAttemptController],providers:[QuizService]})
export class QuizModule {}
