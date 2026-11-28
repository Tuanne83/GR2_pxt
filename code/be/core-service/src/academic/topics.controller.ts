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
import { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { TopicsService } from './topics.service';
import {
  CreateTopicDto,
  ReorderTopicsDto,
  TopicDto,
  TopicListDto,
  TopicResultDto,
  UpdateTopicDto,
} from './dto/topics.dto';

/**
 * FC.LMSC.DMC — danh mục chương môn học, khu vực *Tài liệu học phần* của `SCR-03`.
 *
 * KHÔNG gắn `@Roles` ở mức lớp, có chủ đích: việc **xem** danh mục mở cho mọi
 * người đã đăng nhập (`BR.DMC.01` — Quản trị viên, sinh viên và giảng viên khác
 * chỉ xem), còn quyền **sửa** hẹp hơn mọi vai trò đơn lẻ nên không diễn tả được
 * bằng danh sách vai trò: phải là Giảng viên *đang phụ trách lớp Đang hoạt động
 * của chính môn đó*. Điều kiện ấy nằm trong tầng nghiệp vụ.
 */
@ApiTags('Danh mục chương môn học (FC.LMSC.DMC)')
@ApiBearerAuth()
@Controller('academic')
export class TopicsController {
  constructor(private readonly topics: TopicsService) {}

  @Get('courses/:courseId/topics')
  @ApiOperation({
    summary: 'Danh mục chương của một môn học',
    description:
      'Gồm cả chương đang ẩn, theo thứ tự. Cờ `canEdit` cho biết người gọi có được sửa hay ' +
      'chỉ xem; `atCapacity` để làm mờ nút Thêm khi môn đã đạt 50 chương.',
  })
  @ApiResponse({ status: 200, type: TopicListDto })
  list(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<TopicListDto> {
    return this.topics.list(courseId, user);
  }

  @Post('courses/:courseId/topics')
  @ApiOperation({ summary: 'Thêm chương vào cuối danh mục' })
  @ApiResponse({ status: 201, type: TopicResultDto })
  @ApiResponse({ status: 403, description: 'E-LM-12 — không phụ trách lớp đang hoạt động nào của môn' })
  @ApiResponse({ status: 409, description: 'E-LM-11 — mã chương đã tồn tại trong môn' })
  create(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateTopicDto,
  ): Promise<TopicResultDto> {
    return this.topics.create(courseId, dto, user);
  }

  @Post('courses/:courseId/topics/reorder')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Sắp xếp lại thứ tự chương',
    description:
      'Gửi TOÀN BỘ danh sách chương của môn theo thứ tự mới. Thiếu hoặc thừa một mã thì từ ' +
      'chối cả lượt — ghi một phần sẽ để lại thứ tự lẫn lộn.',
  })
  @ApiResponse({ status: 200, type: TopicListDto })
  reorder(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ReorderTopicsDto,
  ): Promise<TopicListDto> {
    return this.topics.reorder(courseId, dto, user);
  }

  @Patch('topics/:id')
  @ApiOperation({ summary: 'Sửa mã hoặc tên chương' })
  @ApiResponse({ status: 200, type: TopicDto })
  @ApiResponse({ status: 409, description: 'E-LM-11 — mã chương đã tồn tại trong môn' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateTopicDto,
  ): Promise<TopicDto> {
    return this.topics.update(id, dto, user);
  }

  @Post('topics/:id/hide')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Ẩn chương',
    description:
      'Chương ẩn không chọn được cho dữ liệu mới; câu hỏi, chặng lộ trình và tài liệu cũ đã ' +
      'gắn chương vẫn giữ nguyên nhãn.',
  })
  @ApiResponse({ status: 200, type: TopicDto })
  hide(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<TopicDto> {
    return this.topics.setVisibility(id, true, user);
  }

  @Post('topics/:id/show')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Hiện lại chương đang ẩn' })
  @ApiResponse({ status: 200, type: TopicDto })
  show(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<TopicDto> {
    return this.topics.setVisibility(id, false, user);
  }

  @Delete('topics/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Xóa chương chưa được dùng',
    description: 'Chương đã có dữ liệu tham chiếu bị chặn — dùng Ẩn thay vì xóa.',
  })
  @ApiResponse({ status: 409, description: 'E-LM-03 — chương đã được dùng' })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.topics.remove(id, user);
  }
}
