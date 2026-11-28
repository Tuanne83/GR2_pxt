import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { WorkspaceService } from './workspace.service';
import {
  ClassWorkspaceDto,
  DashboardDto,
  ListDashboardQueryDto,
} from './dto/workspace.dto';

/**
 * FC.LMSC.KGL — `SCR-02` (Dashboard) và `SCR-03` (Không gian lớp học).
 *
 * Không gắn `@Roles`: cả ba vai trò đều có Dashboard, chỉ khác phạm vi lớp nhìn
 * thấy. Quyền vào từng lớp do `ClassAccessService` chặn theo tư cách thành viên
 * (`E-LM-07`), không theo vai trò.
 */
@ApiTags('Dashboard và Không gian lớp học (FC.LMSC.KGL)')
@ApiBearerAuth()
@Controller('workspace')
export class WorkspaceController {
  constructor(private readonly workspace: WorkspaceService) {}

  @Get('dashboard')
  @ApiOperation({
    summary: 'Danh sách lớp học phần theo học kỳ, kèm bộ đếm thông báo chưa đọc',
    description:
      'Mặc định lấy học kỳ hiện hành. Giảng viên thấy lớp mình phụ trách, sinh viên thấy lớp ' +
      'đang ghi danh, Quản trị viên thấy mọi lớp của kỳ. Không có lớp nào thì `emptyMessage` ' +
      'mang câu hiển thị cho khung trạng thái trống.',
  })
  @ApiResponse({ status: 200, type: DashboardDto })
  dashboard(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListDashboardQueryDto,
  ): Promise<DashboardDto> {
    return this.workspace.dashboard(user, query);
  }

  @Get('classes/:classId')
  @ApiOperation({
    summary: 'Không gian lớp học chi tiết',
    description:
      'Gồm thông tin lớp, giảng viên phụ trách, danh sách sinh viên đang học, trạng thái khả ' +
      'dụng thật của bốn phân hệ AI và thanh tab theo vai trò. Tab của phân hệ AI đang tắt vẫn ' +
      'trả về kèm câu thông báo E-LM-09 để giao diện gắn nhãn Tạm ngưng.',
  })
  @ApiResponse({ status: 200, type: ClassWorkspaceDto })
  @ApiResponse({ status: 403, description: 'E-LM-07 — không phải thành viên lớp học phần' })
  classWorkspace(
    @Param('classId', ParseUUIDPipe) classId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ClassWorkspaceDto> {
    return this.workspace.classWorkspace(classId, user);
  }
}
