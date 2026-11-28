import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { user_role } from '@prisma/client';
import { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { AccountsService } from './accounts.service';
import { AccountListDto } from './dto/account-list.dto';
import { CreateAccountDto, CreateAccountResultDto } from './dto/create-account.dto';
import { AccountStatusResultDto, LockAccountDto } from './dto/lock-account.dto';
import { ListAccountsQueryDto } from './dto/list-accounts-query.dto';
import {
  ResetTempPasswordDto,
  ResetTempPasswordResultDto,
  SuggestedTempPasswordDto,
} from './dto/reset-temp-password.dto';
import { TempPasswordService } from './temp-password.service';
import { UpdateAccountDto, UpdateAccountResultDto } from './dto/update-account.dto';

/**
 * FC.AUTH.QLT — màn hình `SCR-AD-01`, chỉ Quản trị viên.
 *
 * `@Roles` đặt ở mức lớp nên áp cho MỌI điểm cuối bên dưới: thêm điểm cuối mới
 * vào đây là đã được bảo vệ, không phải nhớ gắn lại từng chỗ (`BR-11`, lỗi
 * `E-AU-08` do `RolesGuard` trả về).
 */
@ApiTags('Quản trị tài khoản (FC.AUTH.QLT)')
@ApiBearerAuth()
@Roles(user_role.admin)
@Controller('admin/accounts')
export class AccountsController {
  constructor(
    private readonly accounts: AccountsService,
    private readonly tempPasswords: TempPasswordService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Tra cứu danh sách tài khoản kèm thẻ thống kê tổng quan',
    description:
      'Tìm theo Họ tên / Mã định danh / Email tổ chức và lọc theo Vai trò, Khoa-Viện, Trạng thái. ' +
      'Thẻ thống kê đếm trên toàn hệ thống, không đổi theo bộ lọc. Không có dòng nào khớp thì ' +
      'items rỗng — giao diện hiển thị trạng thái bảng trống của NL.03.',
  })
  @ApiResponse({ status: 200, type: AccountListDto })
  @ApiResponse({ status: 403, description: 'E-AU-08 — không phải Quản trị viên' })
  list(@Query() query: ListAccountsQueryDto): Promise<AccountListDto> {
    return this.accounts.list(query);
  }

  @Post()
  @ApiOperation({
    summary: 'Cấp phát tài khoản người dùng đơn lẻ',
    description:
      'Tài khoản mới luôn ở trạng thái Chờ kích hoạt kèm hạn 30 ngày, nên lần đăng nhập đầu ' +
      'tiên bắt buộc đi qua luồng đổi mật khẩu. Phản hồi KHÔNG chứa lại mật khẩu khởi tạo — ' +
      'giao diện đang giữ chuỗi vừa gửi lên. Nhập danh sách hàng loạt từ tệp bảng tính chưa ' +
      'thuộc phạm vi GR2.',
  })
  @ApiResponse({ status: 201, type: CreateAccountResultDto })
  @ApiResponse({ status: 400, description: 'E-AU-03 — mật khẩu khởi tạo ngoài khoảng 9–64 ký tự' })
  @ApiResponse({ status: 409, description: 'E-AU-05 — trùng Mã định danh hoặc Email tổ chức' })
  create(
    @CurrentUser() admin: AuthenticatedUser,
    @Body() dto: CreateAccountDto,
  ): Promise<CreateAccountResultDto> {
    return this.accounts.create(dto, admin.userId);
  }

  /**
   * Chuỗi gợi ý cho hộp thoại đặt lại mật khẩu. Không gán cho tài khoản nào,
   * nên bấm *Sinh lại* bao nhiêu lần cũng không để lại dấu vết.
   */
  @Get('temp-password')
  @ApiOperation({ summary: 'Sinh mật khẩu tạm 12 ký tự để hiển thị trong hộp thoại' })
  @ApiResponse({ status: 200, type: SuggestedTempPasswordDto })
  suggestTempPassword(): SuggestedTempPasswordDto {
    return { tempPassword: this.tempPasswords.generate() };
  }

  @Post(':id/reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Đặt lại mật khẩu khởi tạo tạm thời cho một tài khoản',
    description:
      'Tài khoản quay về Chờ kích hoạt kèm hạn 30 ngày mới và mọi phiên đang mở bị thu hồi ngay. ' +
      'Phản hồi KHÔNG chứa lại chuỗi mật khẩu — giao diện đang giữ chuỗi vừa gửi lên.',
  })
  @ApiResponse({ status: 200, type: ResetTempPasswordResultDto })
  @ApiResponse({ status: 400, description: 'E-AU-03 — mật khẩu tạm ngoài khoảng 9–64 ký tự' })
  resetPassword(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() admin: AuthenticatedUser,
    @Body() dto: ResetTempPasswordDto,
  ): Promise<ResetTempPasswordResultDto> {
    return this.accounts.resetTempPassword(id, admin.userId, dto.tempPassword);
  }

  @Post(':id/lock')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Khóa tài khoản, ngắt hiệu lực mọi phiên đang mở',
    description:
      'Chặn hai trường hợp: tài khoản của chính Quản trị viên đang đăng nhập, và Giảng viên còn ' +
      'phụ trách lớp học phần đang hoạt động.',
  })
  @ApiResponse({ status: 200, type: AccountStatusResultDto })
  @ApiResponse({
    status: 403,
    description: 'E-AU-07 — tự khóa chính mình hoặc Giảng viên còn lớp đang mở · E-AU-08 — sai vai trò',
  })
  lock(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() admin: AuthenticatedUser,
    @Body() dto: LockAccountDto,
  ): Promise<AccountStatusResultDto> {
    return this.accounts.lock(id, admin.userId, dto);
  }

  @Post(':id/unlock')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Mở khóa tài khoản',
    description:
      'Tài khoản từng tự đặt mật khẩu cá nhân thì về Đang hoạt động; chưa từng đặt thì về ' +
      'Chờ kích hoạt kèm hạn 30 ngày mới.',
  })
  @ApiResponse({ status: 200, type: AccountStatusResultDto })
  unlock(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() admin: AuthenticatedUser,
  ): Promise<AccountStatusResultDto> {
    return this.accounts.unlock(id, admin.userId);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Sửa Họ và tên hoặc Khoa / Viện của tài khoản',
    description:
      'Không sửa được Mã định danh và Vai trò để bảo toàn lịch sử học vụ — gửi hai trường đó lên ' +
      'sẽ bị từ chối.',
  })
  @ApiResponse({ status: 200, type: UpdateAccountResultDto })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() admin: AuthenticatedUser,
    @Body() dto: UpdateAccountDto,
  ): Promise<UpdateAccountResultDto> {
    return this.accounts.update(id, admin.userId, dto);
  }
}
