import { Body, Controller, Get, HttpCode, HttpStatus, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { AuthenticatedUser } from './auth.types';
import { AllowPasswordChangeSession } from './decorators/allow-password-change-session.decorator';
import { CurrentUser } from './decorators/current-user.decorator';
import { Public } from './decorators/public.decorator';
import { ActivateAccountDto } from './dto/activate-account.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { LoginDto } from './dto/login.dto';
import { LoginResponseDto } from './dto/login-response.dto';
import { PasswordChangeResultDto } from './dto/password-change-result.dto';

/** FC.AUTH.DNH — Đăng nhập, đăng xuất và điều hướng phân quyền */
@ApiTags('Xác thực (FC.AUTH.DNH, FC.AUTH.DMK)')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Đăng nhập bằng Email tổ chức hoặc Mã định danh',
    description:
      'Tài khoản Đang hoạt động được cấp phiên đầy đủ và mã màn hình theo vai trò. ' +
      'Tài khoản Chờ kích hoạt còn trong hạn 30 ngày được cấp phiên tạm chỉ để đổi mật khẩu lần đầu.',
  })
  @ApiResponse({ status: 200, type: LoginResponseDto })
  @ApiResponse({ status: 401, description: 'E-AU-01 — thông tin đăng nhập không chính xác' })
  @ApiResponse({ status: 403, description: 'E-AU-02 — tài khoản bị khóa hoặc mật khẩu tạm hết hạn' })
  login(@Body() dto: LoginDto): Promise<LoginResponseDto> {
    return this.auth.login(dto);
  }

  // Phiên tạm cũng phải đăng xuất được, nên cho đi qua.
  @AllowPasswordChangeSession()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Đăng xuất, thu hồi hiệu lực phiên hiện tại' })
  logout(@CurrentUser() user: AuthenticatedUser): Promise<void> {
    return this.auth.logout(user.sessionId);
  }

  /** FC.AUTH.DMK — Kích hoạt tài khoản lần đầu và đổi mật khẩu cá nhân */
  @AllowPasswordChangeSession()
  @Post('activate')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Kích hoạt tài khoản lần đầu, đặt mật khẩu cá nhân mới',
    description:
      'Gọi bằng phiên tạm nhận được khi đăng nhập với mật khẩu khởi tạo. Không cần nhập lại ' +
      'mật khẩu hiện tại. Thành công thì tài khoản chuyển sang Đang hoạt động và phiên tạm được ' +
      'nâng thành phiên chính thức — giao diện phải thay mã phiên cũ bằng accessToken trả về.',
  })
  @ApiResponse({ status: 200, type: PasswordChangeResultDto })
  @ApiResponse({ status: 400, description: 'E-AU-03 — mật khẩu mới không hợp lệ' })
  activate(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ActivateAccountDto,
  ): Promise<PasswordChangeResultDto> {
    return this.auth.activateFirstPassword(user.userId, user.sessionId, dto);
  }

  @Patch('password')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Tự đổi mật khẩu cá nhân định kỳ',
    description:
      'Giữ nguyên phiên trên thiết bị hiện tại, thu hồi các phiên trên thiết bị khác. ' +
      'Chỉ dùng được với phiên đầy đủ — tài khoản chưa kích hoạt phải gọi /auth/activate.',
  })
  @ApiResponse({ status: 200, type: PasswordChangeResultDto })
  @ApiResponse({ status: 400, description: 'E-AU-04 mật khẩu hiện tại sai · E-AU-03 mật khẩu mới không hợp lệ' })
  changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ChangePasswordDto,
  ): Promise<PasswordChangeResultDto> {
    return this.auth.changeOwnPassword(user.userId, user.sessionId, dto);
  }

  @AllowPasswordChangeSession()
  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Thông tin phiên hiện tại',
    description:
      'Giao diện gọi khi mở lại SCR-01: phiên còn hiệu lực thì chuyển thẳng tới mã màn trả về, ' +
      'không bắt nhập lại mật khẩu.',
  })
  me(@CurrentUser() user: AuthenticatedUser) {
    return this.auth.currentSession(user.userId, user.scope);
  }
}
