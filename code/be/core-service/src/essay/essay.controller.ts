import {
  Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Put,
  StreamableFile, UploadedFile, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import {
  CreateAssignmentDto, PatchAssignmentDto, SaveRubricDto, SaveScoresDto,
} from './dto/essay.dto';
import { EssayService } from './essay.service';

/**
 * Cùng mức chặn cứng với `EssaySubmissionController` — cao hơn hạn mức nghiệp vụ 20 MB
 * của `BR-03` để `EssayService` còn trả đúng `E-EG-04` thay vì lỗi HTTP trần.
 */
const HARD_UPLOAD_CAP_BYTES = 50 * 1024 * 1024;

/**
 * Thao tác của giảng viên phụ trách lớp — `FC.CBTL.TDB`, `KGC`, `CBD`.
 *
 * Không dùng `@Roles`: vai trò giảng viên chung không chứng minh quyền trên một lớp cụ
 * thể. Quyền được phân giải theo từng bài tập trong `EssayService`, và `classId` luôn lấy
 * từ dịch vụ chấm chứ không từ thân yêu cầu.
 */
@ApiTags('Chấm tự luận AI (CBTL)')
@ApiBearerAuth()
@Controller('essay')
export class EssayController {
  constructor(private readonly essay: EssayService) {}

  @Post('classes/:classId/assignments')
  @ApiOperation({ summary: 'Tạo bài tập tự luận ở trạng thái nháp' })
  create(
    @Param('classId', ParseUUIDPipe) classId: string,
    @Body() body: CreateAssignmentDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.essay.createAssignment(classId, body, user);
  }

  @Get('classes/:classId/assignments')
  @ApiOperation({ summary: 'Danh sách bài tập tự luận của lớp' })
  list(
    @Param('classId', ParseUUIDPipe) classId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.essay.listAssignments(classId, user);
  }

  @Get('assignments/:assignmentId')
  @ApiOperation({ summary: 'Xem bài tập kèm bảng barem và độ phủ chuẩn đầu ra' })
  detail(
    @Param('assignmentId', ParseUUIDPipe) assignmentId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.essay.getAssignment(assignmentId, user);
  }

  @Patch('assignments/:assignmentId')
  @ApiOperation({ summary: 'Sửa thông tin đề bài và mốc thời gian' })
  patch(
    @Param('assignmentId', ParseUUIDPipe) assignmentId: string,
    @Body() body: PatchAssignmentDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.essay.patchAssignment(assignmentId, body, user);
  }

  @Post('assignments/:assignmentId/rubric/suggest')
  @ApiOperation({
    summary: 'AI gợi ý 3 đến 5 tiêu chí barem từ đề bài và đáp án tóm tắt',
    description:
      'Trả về đề xuất CHƯA lưu. Dịch vụ gợi ý gián đoạn thì tuyến này lỗi, và `BR-01` ' +
      'buộc giao diện vẫn cho giảng viên nhập tay bình thường.',
  })
  suggest(
    @Param('assignmentId', ParseUUIDPipe) assignmentId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.essay.suggestRubric(assignmentId, user);
  }

  @Put('assignments/:assignmentId/rubric')
  @ApiOperation({
    summary: 'Ghi lại cả bảng barem',
    description:
      'Ghi cả bảng thay vì sửa từng tiêu chí vì `BR-01` ràng buộc trên TỔNG điểm: sửa lẻ ' +
      'thì mọi bước trung gian đều vi phạm tổng 10.0. Tuyến này KHÔNG chặn khi tổng chưa ' +
      'đủ — `BR-14` cho lưu barem còn dở; phép kiểm `E-EG-01` nằm ở bước xuất bản.',
  })
  saveRubric(
    @Param('assignmentId', ParseUUIDPipe) assignmentId: string,
    @Body() body: SaveRubricDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.essay.saveRubric(assignmentId, body, user);
  }

  @Post('assignments/:assignmentId/publish')
  @ApiOperation({ summary: 'Xuất bản bài tập, mở cổng nhận bài cho lớp' })
  publish(
    @Param('assignmentId', ParseUUIDPipe) assignmentId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.essay.publishAssignment(assignmentId, user);
  }

  @Put('assignments/:assignmentId/prompt-attachment')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: HARD_UPLOAD_CAP_BYTES } }))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } },
  })
  @ApiOperation({
    summary: 'Đính kèm (hoặc thay) tệp PDF minh họa đề bài, tối đa 20 MB',
    description:
      'Chỉ nhận `.pdf`, cùng ngưỡng với bài nộp của sinh viên. Gọi lại khi đã có tệp thì ' +
      'thay tệp cũ — không cần gỡ trước. Sai định dạng hoặc quá nặng trả `E-EG-04`.',
  })
  uploadPromptAttachment(
    @Param('assignmentId', ParseUUIDPipe) assignmentId: string,
    @UploadedFile() file: Express.Multer.File | undefined,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.essay.uploadPromptAttachment(assignmentId, file, user);
  }

  @Delete('assignments/:assignmentId/prompt-attachment')
  @ApiOperation({ summary: 'Gỡ tệp minh họa đề bài' })
  removePromptAttachment(
    @Param('assignmentId', ParseUUIDPipe) assignmentId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.essay.removePromptAttachment(assignmentId, user);
  }

  @Get('assignments/:assignmentId/prompt-attachment/download')
  @ApiOperation({
    summary: 'Xem hoặc tải tệp minh họa đề bài',
    description:
      'Mở cho MỌI thành viên lớp (giảng viên và sinh viên) — đây là phần đề bài, không ' +
      'phải đáp án mẫu nên không áp `BR-12` ẩn với sinh viên.',
  })
  @ApiResponse({ status: 200, description: 'Nội dung tệp PDF gốc' })
  async downloadPromptAttachment(
    @Param('assignmentId', ParseUUIDPipe) assignmentId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<StreamableFile> {
    const { stream, fileName } = await this.essay.downloadPromptAttachment(assignmentId, user);
    return new StreamableFile(stream, {
      type: 'application/pdf',
      disposition: `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`,
    });
  }

  @Get('assignments/:assignmentId/submissions')
  @ApiOperation({
    summary: 'Danh sách bài nộp của lớp cho không gian chấm',
    description:
      'Đã ghép tên sinh viên và cả những người CHƯA nộp gì — danh sách ghi danh nằm ở ' +
      'Core, dịch vụ chấm chỉ biết các bài đã có bản ghi.',
  })
  submissions(
    @Param('assignmentId', ParseUUIDPipe) assignmentId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.essay.listSubmissions(assignmentId, user);
  }

  @Get('submissions/:submissionId/file')
  @ApiOperation({
    summary: 'Xem hoặc tải tệp PDF của một bài nộp',
    description:
      'Mở cho chính sinh viên nộp bài hoặc giảng viên phụ trách lớp (`BR-12`). Bài nộp ' +
      'dạng văn bản (không có tệp) trả 404.',
  })
  @ApiResponse({ status: 200, description: 'Nội dung tệp PDF gốc' })
  async downloadSubmissionFile(
    @Param('submissionId', ParseUUIDPipe) submissionId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<StreamableFile> {
    const { stream, fileName } = await this.essay.downloadSubmissionFile(submissionId, user);
    return new StreamableFile(stream, {
      type: 'application/pdf',
      disposition: `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`,
    });
  }

  @Get('submissions/:submissionId')
  @ApiOperation({ summary: 'Một bài nộp kèm điểm AI đề xuất, bằng chứng và lưu vết sửa điểm' })
  submission(
    @Param('submissionId', ParseUUIDPipe) submissionId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.essay.submissionDetail(submissionId, user);
  }

  @Put('submissions/:submissionId/scores')
  @ApiOperation({
    summary: 'Ghi điểm chốt và nhận xét của giảng viên cho từng tiêu chí',
    description:
      'Bài ĐÃ công bố thì `reason` là bắt buộc (`BR-11`) và phản hồi mang ' +
      '`changedAfterPublish: true` — tín hiệu để giao diện bôi đỏ điểm mới.',
  })
  saveScores(
    @Param('submissionId', ParseUUIDPipe) submissionId: string,
    @Body() body: SaveScoresDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.essay.saveScores(submissionId, body, user);
  }

  @Post('submissions/:submissionId/approve')
  @ApiOperation({
    summary: 'Lưu đánh giá, chuyển bài sang Đã duyệt',
    description:
      'Bài đang Chấm lỗi mà giảng viên tự nhập điểm cũng dùng tuyến này và đi THẲNG sang ' +
      'Đã duyệt, không qua Chờ giảng viên duyệt (`BR-15` lối ra b).',
  })
  approve(
    @Param('submissionId', ParseUUIDPipe) submissionId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.essay.approveSubmission(submissionId, user);
  }

  @Post('submissions/:submissionId/regrade-ai')
  @ApiOperation({ summary: 'Đẩy một bài Chấm lỗi về hàng đợi chấm (BR-15 lối ra a)' })
  regrade(
    @Param('submissionId', ParseUUIDPipe) submissionId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.essay.regradeByAi(submissionId, user);
  }

  @Post('assignments/:assignmentId/publish-scores')
  @ApiOperation({
    summary: 'Phê duyệt hàng loạt và công bố điểm cho cả lớp',
    description:
      'Bài đang Chấm lỗi được tự giữ lại và trả về trong `heldBack` (`BR-08`). Không trả ' +
      'phổ điểm: phần đó đã cắt khỏi phạm vi S6.',
  })
  publishScores(
    @Param('assignmentId', ParseUUIDPipe) assignmentId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.essay.publishScores(assignmentId, user);
  }
}
