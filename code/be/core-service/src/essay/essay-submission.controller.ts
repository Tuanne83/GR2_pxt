import {
  Body, Controller, Get, Param, ParseUUIDPipe, Post, Put, UploadedFile, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { SaveDraftDto, SubmitTextDto } from './dto/essay.dto';
import { EssayService } from './essay.service';

/**
 * Chặn cứng ở tầng nhận tệp, cao hơn hạn mức nghiệp vụ 20 MB của `BR-03`.
 *
 * Hai mức khác nhau có chủ đích: mức này chỉ để một yêu cầu khổng lồ không ngốn hết bộ
 * nhớ tiến trình trước khi tới được phép kiểm nghiệp vụ. Tệp 21 MB phải đi qua đây để
 * `EssayService` còn trả về đúng `E-EG-04` kèm câu thông báo của tài liệu — chặn ở
 * interceptor thì sinh viên nhận một lỗi HTTP trần không có mã nghiệp vụ.
 */
const HARD_UPLOAD_CAP_BYTES = 50 * 1024 * 1024;

/**
 * Thao tác của sinh viên trên bài tự luận của chính mình — `FC.CBTL.LNB`.
 *
 * Tách khỏi `EssayController` theo đúng cách `QuizAttemptController` tách khỏi
 * `QuizController`: hai nhóm tuyến này khác nhau cả về tư cách người gọi lẫn về phép kiểm
 * quyền, gộp một chỗ là mời nhầm lẫn "tuyến này dành cho ai".
 *
 * Mọi tuyến ở đây lấy `studentId` từ **phiên đăng nhập**, không từ đường dẫn hay thân yêu
 * cầu — `BR-12`.
 */
@ApiTags('Chấm tự luận AI (CBTL) — sinh viên')
@ApiBearerAuth()
@Controller('essay')
export class EssaySubmissionController {
  constructor(private readonly essay: EssayService) {}

  @Get('assignments/:assignmentId/my-submission')
  @ApiOperation({
    summary: 'Mở bài tập kèm bài nộp của chính người gọi',
    description:
      'Điểm từng tiêu chí chỉ có trong phản hồi khi bài đã ở Đã công bố hoặc Đã công bố ' +
      'lại — `BR-05`. Cổng Core CẮT trường đó ở các trạng thái khác chứ không để giao ' +
      'diện tự ẩn: ẩn trên màn hình vẫn là đã gửi điểm qua dây.',
  })
  mine(
    @Param('assignmentId', ParseUUIDPipe) assignmentId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.essay.mySubmission(assignmentId, user);
  }

  @Put('assignments/:assignmentId/draft')
  @ApiOperation({
    summary: 'Lưu nháp nội dung đang soạn',
    description: 'Giao diện gọi mỗi 30 giây (`BR-03`). Không đổi trạng thái bài nộp.',
  })
  draft(
    @Param('assignmentId', ParseUUIDPipe) assignmentId: string,
    @Body() body: SaveDraftDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.essay.saveDraft(assignmentId, body.draftText, user);
  }

  @Post('assignments/:assignmentId/submission')
  @ApiOperation({
    summary: 'Nộp bài dạng văn bản gõ trực tiếp',
    description:
      'Chuyển bài sang Đã nộp và cho nộp đè nhiều lần trước hạn đóng (`BR-02`). CHƯA đẩy ' +
      'vào hàng đợi chấm — việc đó do tuyến `confirm`.',
  })
  submitText(
    @Param('assignmentId', ParseUUIDPipe) assignmentId: string,
    @Body() body: SubmitTextDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.essay.submitText(assignmentId, body.contentText, user);
  }

  @Post('assignments/:assignmentId/submission/file')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: HARD_UPLOAD_CAP_BYTES } }))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } },
  })
  @ApiOperation({
    summary: 'Nộp bài dạng tệp PDF, tối đa 20 MB',
    description:
      'Phạm vi S6 CHỈ nhận `.pdf`: ảnh quét bài viết tay thuộc phần OCR đã cắt, nhận ảnh ' +
      'vào là nhận một tệp không ai bóc tách được. Sai định dạng hoặc quá nặng trả `E-EG-04`.',
  })
  submitFile(
    @Param('assignmentId', ParseUUIDPipe) assignmentId: string,
    @UploadedFile() file: Express.Multer.File | undefined,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.essay.submitFile(assignmentId, file, user);
  }

  @Post('submissions/:submissionId/confirm')
  @ApiOperation({
    summary: 'Chốt khóa bài và đẩy vào hàng đợi chấm',
    description:
      'Một chiều: sau lệnh này bài sang Đang chấm và không nộp lại được (`E-EG-02`).',
  })
  confirm(
    @Param('submissionId', ParseUUIDPipe) submissionId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.essay.confirmSubmission(submissionId, user);
  }
}
