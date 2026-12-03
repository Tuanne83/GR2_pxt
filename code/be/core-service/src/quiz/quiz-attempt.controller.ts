import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AnswerDto } from './dto/quiz.dto';
import { QuizService } from './quiz.service';

/**
 * Chỉ sinh viên đang học đúng lớp và sở hữu bài làm được truy cập.
 * Không dùng @Roles vì vai trò sinh viên không đủ chứng minh quyền trên lớp hoặc bài làm.
 */
@ApiTags('Làm bài trắc nghiệm (QLTN)')
@ApiBearerAuth()
@Controller('quiz')
export class QuizAttemptController {
  constructor(private readonly quiz: QuizService) {}

  @Get('classes/:classId/exams')
  @ApiOperation({ summary: 'Danh sách đề đã xuất bản của lớp và trạng thái bài làm của sinh viên' })
  publishedExams(
    @Param('classId', ParseUUIDPipe) classId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.quiz.publishedExams(classId, user);
  }

  @Post('classes/:classId/exams/:examId/attempts')
  @ApiOperation({ summary: 'Bắt đầu hoặc tiếp tục bài làm đang dở' })
  start(
    @Param('classId', ParseUUIDPipe) classId: string,
    @Param('examId', ParseUUIDPipe) examId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.quiz.start(classId, examId, user);
  }

  @Put('attempts/:attemptId/answers/:questionId')
  @ApiOperation({ summary: 'Lưu ngay lựa chọn của một câu hỏi' })
  answer(
    @Param('attemptId', ParseUUIDPipe) attemptId: string,
    @Param('questionId', ParseUUIDPipe) questionId: string,
    @Body() body: AnswerDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.quiz.attempt(attemptId, `/answers/${questionId}`, 'PUT', body, user);
  }

  @Post('attempts/:attemptId/submit')
  @ApiOperation({ summary: 'Nộp bài và chấm điểm' })
  submit(
    @Param('attemptId', ParseUUIDPipe) attemptId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.quiz.attempt(attemptId, '/submit', 'POST', {}, user);
  }

  @Get('attempts/:attemptId/result')
  @ApiOperation({ summary: 'Xem kết quả theo thời điểm mở đáp án của đề' })
  result(
    @Param('attemptId', ParseUUIDPipe) attemptId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.quiz.attempt(attemptId, '/result', 'GET', undefined, user);
  }
}
