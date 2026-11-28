import { Body, Controller, Get, HttpCode, HttpStatus, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { user_role } from '@prisma/client';
import { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { SystemConfigService } from './system-config.service';
import {
  SaveConfigResultDto,
  SystemConfigDto,
  SystemHealthDto,
  UpdateSystemConfigDto,
} from './dto/system-config.dto';

/**
 * FC.LMSC.CHH — màn hình `SCR-AD-03`, chỉ Quản trị viên.
 *
 * `@Roles` ở mức lớp nên mọi điểm cuối bên dưới đều được bảo vệ sẵn.
 */
@ApiTags('Cấu hình hệ thống và giám sát (FC.LMSC.CHH)')
@ApiBearerAuth()
@Roles(user_role.admin)
@Controller('admin/config')
export class SystemConfigController {
  constructor(private readonly config: SystemConfigService) {}

  @Get()
  @ApiOperation({
    summary: 'Bốn khối dữ liệu của bảng điều khiển vận hành',
    description:
      'Công tắc bốn phân hệ AI kèm phạm vi lớp áp dụng, bốn hạn mức kèm biên hợp lệ, sức khỏe ' +
      'chín nút dịch vụ và hai mươi dòng nhật ký kiểm toán gần nhất.',
  })
  @ApiResponse({ status: 200, type: SystemConfigDto })
  get(): Promise<SystemConfigDto> {
    return this.config.get();
  }

  @Post('health-check')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Thăm dò lại sức khỏe chín nút dịch vụ',
    description:
      'Phục vụ nút *Kiểm tra kết nối* và *Làm mới*. Nút không phản hồi trong 3 giây bị báo mất ' +
      'kết nối, nhưng phần còn lại của màn hình vẫn trả về bình thường.',
  })
  @ApiResponse({ status: 200, type: SystemHealthDto })
  healthCheck(): Promise<SystemHealthDto> {
    return this.config.probeHealth();
  }

  @Put()
  @ApiOperation({
    summary: 'Lưu và áp dụng thay đổi cấu hình',
    description:
      'Chỉ gửi những khóa muốn đổi. Một ô sai biên thì cả lượt bị từ chối và cấu hình đang chạy ' +
      'giữ nguyên; lưu thành công thì có hiệu lực ngay cho các yêu cầu tiếp theo.',
  })
  @ApiResponse({ status: 200, type: SaveConfigResultDto })
  @ApiResponse({ status: 400, description: 'E-LM-08 — thông số hạn mức ngoài biên cho phép' })
  save(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateSystemConfigDto,
  ): Promise<SaveConfigResultDto> {
    return this.config.save(dto, user.userId);
  }
}
