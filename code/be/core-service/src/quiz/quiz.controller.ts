import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CreateSetDto, PatchQuestionDto, PublishDto, QuestionDto, RegradeDto } from './dto/quiz.dto';
import { QuizService } from './quiz.service';

/**
 * Giảng viên chỉ được thao tác đề của lớp mình phụ trách.
 * Không dùng @Roles vì vai trò giảng viên chung không chứng minh quyền trên một lớp cụ thể.
 */
@ApiTags('Trắc nghiệm AI (QLTN)')
@ApiBearerAuth()
@Controller('quiz')
export class QuizController {
  constructor(private readonly quiz: QuizService) {}

  @Post('classes/:classId/materials/:materialId/sets')
  @ApiOperation({ summary: 'Tạo tác vụ sinh câu hỏi từ tài liệu của lớp' })
  create(
    @Param('classId', ParseUUIDPipe) classId: string,
    @Param('materialId', ParseUUIDPipe) materialId: string,
    @Body() body: CreateSetDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.quiz.create(classId, materialId, body, user);
  }

  @Get('classes/:classId/sets')
  @ApiOperation({ summary: 'Theo dõi các tác vụ sinh câu hỏi của lớp' })
  list(
    @Param('classId', ParseUUIDPipe) classId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.quiz.list(classId, user);
  }

  @Get('classes/:classId/exams/overview')
  @ApiOperation({
    summary: 'Đề đã xuất bản của lớp kèm số sinh viên đã nộp — màn theo dõi của giảng viên',
    description:
      'Path khác `GET classes/:classId/exams` (của `QuizAttemptController`, dành cho sinh viên) ' +
      'để tránh 2 controller cùng khai 1 route trong cùng `@Controller(\'quiz\')`.',
  })
  overview(
    @Param('classId', ParseUUIDPipe) classId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.quiz.instructorExams(classId, user);
  }

  @Get('sets/:setId')
  @ApiOperation({ summary: 'Xem tác vụ và câu hỏi nháp' })
  async detail(
    @Param('setId', ParseUUIDPipe) setId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const { data, material } = await this.quiz.set(setId, user);
    return { ...data, materialName: material.file_name };
  }

  @Post('sets/:setId/questions')
  @ApiOperation({ summary: 'Thêm câu hỏi thủ công vào bản nháp' })
  add(
    @Param('setId', ParseUUIDPipe) setId: string,
    @Body() body: QuestionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.quiz.edit(setId, '/questions', 'POST', body, user);
  }

  @Patch('sets/:setId/questions/:questionId')
  @ApiOperation({ summary: 'Sửa câu hỏi nháp và đáp án' })
  edit(
    @Param('setId', ParseUUIDPipe) setId: string,
    @Param('questionId', ParseUUIDPipe) questionId: string,
    @Body() body: PatchQuestionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.quiz.edit(setId, `/questions/${questionId}`, 'PATCH', body, user);
  }

  @Delete('sets/:setId/questions/:questionId')
  @ApiOperation({ summary: 'Xóa câu hỏi khỏi bản nháp' })
  remove(
    @Param('setId', ParseUUIDPipe) setId: string,
    @Param('questionId', ParseUUIDPipe) questionId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.quiz.edit(setId, `/questions/${questionId}`, 'DELETE', undefined, user);
  }

  @Post('sets/:setId/publish')
  @ApiOperation({ summary: 'Đóng băng câu hỏi nháp thành bài kiểm tra của lớp' })
  publish(
    @Param('setId', ParseUUIDPipe) setId: string,
    @Body() body: PublishDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.quiz.publish(setId, body, user);
  }

  @Get('exams/:examId')
  @ApiOperation({ summary: 'Xem thông tin bài kiểm tra đã xuất bản' })
  exam(
    @Param('examId', ParseUUIDPipe) examId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.quiz.exam(examId, user);
  }

  @Post('exams/:examId/close-early')
  @ApiOperation({ summary: 'Đóng bài kiểm tra sớm và mở kết quả' })
  close(
    @Param('examId', ParseUUIDPipe) examId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.quiz.examAction(examId, '/close-early', {}, user);
  }

  @Post('exams/:examId/questions/:questionId/regrade')
  @ApiOperation({ summary: 'Sửa đáp án trên bản chụp và chấm lại' })
  regrade(
    @Param('examId', ParseUUIDPipe) examId: string,
    @Param('questionId', ParseUUIDPipe) questionId: string,
    @Body() body: RegradeDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.quiz.examAction(examId, `/questions/${questionId}/regrade`, body, user);
  }

  @Post('sets/:setId/cancel')
  @ApiOperation({ summary: 'Hủy tác vụ sinh câu hỏi' })
  cancel(
    @Param('setId', ParseUUIDPipe) setId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.quiz.edit(setId, '/cancel', 'POST', {}, user);
  }

  @Post('sets/:setId/retry')
  @ApiOperation({ summary: 'Thử lại tác vụ sinh câu hỏi đã lỗi' })
  async retry(
    @Param('setId', ParseUUIDPipe) setId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    // Khóa lưu trữ do Core sở hữu; không nhận storageKey do trình duyệt gửi lên.
    // Gửi lại courseId/materialTopicCode giống create() — việc gán chuẩn
    // (BR-37) phải chạy lại y hệt lần đầu khi thử lại.
    const { material } = await this.quiz.set(setId, user);
    return this.quiz.forward(`/sets/${setId}/retry`, 'POST', {
      storageKey: material.storage_key,
      courseId: material.course_classes.course_id,
      materialTopicCode: material.course_topics?.code ?? null,
    });
  }
}
