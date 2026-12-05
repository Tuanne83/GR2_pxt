import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  StreamableFile,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { MIME_OF } from '../academic/materials.controller';
import { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CreatePathDto, PathEligibilityDto } from './dto/path.dto';
import { PathService } from './path.service';

/**
 * FC.LTHT — Lộ trình học tập cá nhân hóa trong Không gian lớp học.
 *
 * KHÔNG gắn `@Roles`: phép kiểm hẹp hơn mọi vai trò đơn lẻ — phải là sinh viên
 * ĐANG HỌC đúng lớp đó và lớp phải đang bật cờ Lộ trình. Phép kiểm nằm ở
 * `PathService.guard`, trả luôn ngữ cảnh ghi danh cho các bước sau.
 */
@ApiTags('Lộ trình học tập (LTHT)')
@ApiBearerAuth()
@Controller('path/classes/:classId')
export class PathController {
  constructor(private readonly path: PathService) {}

  @Get('eligibility')
  @ApiOperation({
    summary: 'Cổng điều kiện của SCR-LP-01',
    description:
      'Quyết định màn thiết lập mục tiêu hiện cổng chặn, biểu mẫu, hay đi thẳng ' +
      'sang lộ trình đang có. Mỗi lần chỉ trả MỘT `blockedReason`.',
  })
  @ApiResponse({ status: 200, type: PathEligibilityDto })
  async eligibility(
    @Param('classId', ParseUUIDPipe) classId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<PathEligibilityDto> {
    const ctx = await this.path.guard(classId, user);
    return this.path.eligibility(ctx);
  }

  @Post('paths')
  @HttpCode(202)
  @ApiOperation({
    summary: 'Đặt tác vụ sinh lộ trình (FC.LTHT.TMT)',
    description:
      'Trả ngay `jobId`, giao diện theo dõi qua tuyến polling. `409 LP_INFEASIBLE` ' +
      'kèm `recommendedHoursPerWeek` KHÔNG phải lỗi — là tín hiệu hiện hộp cảnh báo ' +
      'tính khả thi; gửi lại cùng body với `acknowledgedInfeasible: true` để tiếp tục.',
  })
  @ApiResponse({ status: 202, description: 'Đã nhận, đang sinh lộ trình' })
  @ApiResponse({ status: 409, description: 'LP_INFEASIBLE · LP_JOB_RUNNING · E-LP-01/03 · NO_TOPIC · NO_MATERIAL' })
  async create(
    @Param('classId', ParseUUIDPipe) classId: string,
    @Body() dto: CreatePathDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<{ jobId: string; status: string }> {
    const ctx = await this.path.guard(classId, user);
    return this.path.create(ctx, dto);
  }

  @Get('jobs/:jobId')
  @ApiOperation({
    summary: 'Trạng thái tác vụ sinh lộ trình',
    description:
      '`queued|processing|succeeded|failed`. `failed` kèm `errorCode: E-LP-04` sau 3 ' +
      'lần thử lại của dịch vụ (`BR-04`) — lượt hạn mức KHÔNG bị trừ.',
  })
  async job(
    @Param('classId', ParseUUIDPipe) classId: string,
    @Param('jobId', ParseUUIDPipe) jobId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<unknown> {
    const ctx = await this.path.guard(classId, user);
    return this.path.job(ctx, jobId);
  }

  @Get('current')
  @ApiOperation({
    summary: 'Lộ trình đang thực hiện (SCR-LP-02)',
    description:
      'Chưa có lộ trình thì trả `{ "path": null }` với mã `200` — không phải `404`: ' +
      '"chưa tạo lộ trình" là một trạng thái hợp lệ của màn hình, không phải lỗi.',
  })
  async current(
    @Param('classId', ParseUUIDPipe) classId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<unknown> {
    const ctx = await this.path.guard(classId, user);
    return this.path.current(ctx);
  }

  @Post('topics/:pathTopicId/complete')
  @ApiOperation({
    summary: 'Tự xác nhận hoàn thành nhiệm vụ tuần (FC.LTHT.TDT)',
    description:
      'Mở khóa tuần kế tiếp và tính lại tiến độ. Ghi `completion_mode = self_confirmed` ' +
      'vì bài kiểm chứng năng lực (`FC.LTHT.KCN`) đã cắt khỏi phạm vi — xem ' +
      '`sprint-roadmap2.md` Mục 4.6. Trả về toàn bộ lộ trình sau cập nhật để giao diện ' +
      'không phải gọi thêm một lượt.',
  })
  async complete(
    @Param('classId', ParseUUIDPipe) classId: string,
    @Param('pathTopicId', ParseUUIDPipe) pathTopicId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<unknown> {
    const ctx = await this.path.guard(classId, user);
    return this.path.completeTopic(ctx, pathTopicId);
  }

  @Post('topics/:pathTopicId/reading-viewed')
  @HttpCode(204)
  @ApiOperation({ summary: 'Đánh dấu đã mở tài liệu của nhiệm vụ tuần' })
  async readingViewed(
    @Param('classId', ParseUUIDPipe) classId: string,
    @Param('pathTopicId', ParseUUIDPipe) pathTopicId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    const ctx = await this.path.guard(classId, user);
    await this.path.markReadingViewed(ctx, pathTopicId);
  }

  @Get('materials/:materialId/view')
  @ApiOperation({
    summary: 'Mở tệp bài giảng của một nhiệm vụ tuần',
    description:
      'Cùng đường với `FC.TGAR.TDP`: `inline` để hiện ngay trong khung xem, và ' +
      '`410 E-TR-06` khi tài liệu đã bị gỡ hoặc thay bản mới sau lúc lộ trình được sinh.',
  })
  @ApiResponse({ status: 410, description: 'E-TR-06 — tài liệu gốc đã thay đổi' })
  async viewMaterial(
    @Param('classId', ParseUUIDPipe) classId: string,
    @Param('materialId', ParseUUIDPipe) materialId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<StreamableFile> {
    const ctx = await this.path.guard(classId, user);
    const { stream, fileName, fileType } = await this.path.openMaterial(ctx, materialId);

    return new StreamableFile(stream, {
      type: MIME_OF[fileType],
      disposition: `inline; filename*=UTF-8''${encodeURIComponent(fileName)}`,
    });
  }
}
