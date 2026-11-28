import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { catalog_status } from '@prisma/client';
import { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { OutcomesService } from './outcomes.service';
import {
  CreateOutcomeDto,
  OutcomeListDto,
  OutcomeResultDto,
  UpdateOutcomeDto,
} from './dto/outcomes.dto';

/**
 * FC.LMSC.CDR — tab *Chuẩn đầu ra môn học* của `SCR-03`, phần nhập tay.
 *
 * Không gắn `@Roles` ở mức lớp, cùng lý do như `TopicsController`: quyền xem mở
 * cho mọi người đã đăng nhập, còn quyền sửa hẹp hơn mọi vai trò đơn lẻ — phải là
 * giảng viên đang phụ trách ít nhất một lớp *Đang hoạt động* của môn
 * (`BR.CDR.01`). Phép kiểm ấy nằm ở `CourseAccessService`.
 */
@ApiTags('Chuẩn đầu ra môn học (FC.LMSC.CDR)')
@ApiBearerAuth()
@Controller('academic')
export class OutcomesController {
  constructor(private readonly outcomes: OutcomesService) {}

  @Get('courses/:courseId/outcomes')
  @ApiOperation({
    summary: 'Danh sách chuẩn đầu ra của một môn học',
    description:
      'Gồm cả chuẩn đang ẩn (giao diện làm mờ). Cờ `canEdit` cho biết có hiện nút thao tác hay ' +
      'không; `atCapacity` để làm mờ nút Thêm khi môn đã đạt 20 chuẩn.',
  })
  @ApiResponse({ status: 200, type: OutcomeListDto })
  list(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<OutcomeListDto> {
    return this.outcomes.list(courseId, user);
  }

  @Post('courses/:courseId/outcomes')
  @ApiOperation({
    summary: 'Thêm chuẩn đầu ra bằng tay',
    description:
      'Chuẩn nhập tay có hiệu lực ngay ở trạng thái *Đang dùng* và được đánh dấu *có sửa tay* — ' +
      'không cần bước duyệt vì không có đề xuất nào của AI.',
  })
  @ApiResponse({ status: 201, type: OutcomeResultDto })
  @ApiResponse({ status: 403, description: 'E-LM-12 — không phụ trách lớp đang hoạt động nào của môn' })
  @ApiResponse({ status: 409, description: 'E-LM-14 — mã chuẩn đã tồn tại, hoặc môn đã đủ 20 chuẩn' })
  create(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Body() dto: CreateOutcomeDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<OutcomeResultDto> {
    return this.outcomes.create(courseId, dto, user);
  }

  @Patch('outcomes/:outcomeId')
  @ApiOperation({
    summary: 'Sửa phát biểu, mức độ đóng góp hoặc mức Bloom',
    description:
      'Không làm mất nhãn chuẩn đã gắn trên câu hỏi và tiêu chí barem cũ, vì nhãn trỏ theo mã ' +
      'định danh chứ không sao chép nội dung phát biểu.',
  })
  @ApiResponse({ status: 200, type: OutcomeResultDto })
  @ApiResponse({ status: 409, description: 'E-LM-14 — mã chuẩn mới đã tồn tại trong môn' })
  update(
    @Param('outcomeId', ParseUUIDPipe) outcomeId: string,
    @Body() dto: UpdateOutcomeDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<OutcomeResultDto> {
    return this.outcomes.update(outcomeId, dto, user);
  }

  @Post('outcomes/:outcomeId/hide')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Ẩn một chuẩn không còn dùng',
    description:
      'Chuẩn ẩn không còn xuất hiện trong danh sách chọn khi sinh đề, lập barem hay tạo chặng lộ ' +
      'trình, nhưng dữ liệu đã gắn vẫn giữ nguyên nhãn chuẩn.',
  })
  @ApiResponse({ status: 200, type: OutcomeResultDto })
  hide(
    @Param('outcomeId', ParseUUIDPipe) outcomeId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<OutcomeResultDto> {
    return this.outcomes.setVisibility(outcomeId, catalog_status.hidden, user);
  }

  @Post('outcomes/:outcomeId/show')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Hiện lại một chuẩn đã ẩn' })
  @ApiResponse({ status: 200, type: OutcomeResultDto })
  show(
    @Param('outcomeId', ParseUUIDPipe) outcomeId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<OutcomeResultDto> {
    return this.outcomes.setVisibility(outcomeId, catalog_status.active, user);
  }

  @Delete('outcomes/:outcomeId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Xóa một chuẩn chưa ai tham chiếu',
    description:
      'Chuẩn đã được ánh xạ chương hoặc ma trận đánh giá trỏ tới thì bị chặn — dùng thao tác Ẩn ' +
      'thay thế để không làm mất nhãn chuẩn của dữ liệu cũ.',
  })
  @ApiResponse({ status: 204, description: 'Đã xóa' })
  @ApiResponse({ status: 409, description: 'E-LM-03 — chuẩn đang được dữ liệu khác tham chiếu' })
  remove(
    @Param('outcomeId', ParseUUIDPipe) outcomeId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.outcomes.remove(outcomeId, user);
  }
}
