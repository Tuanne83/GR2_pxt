import { ApiProperty } from '@nestjs/swagger';
import { user_role } from '@prisma/client';
import { SessionScope } from '../auth.types';

export class AuthenticatedUserDto {
  @ApiProperty({ description: 'Mã định danh tài khoản' }) id!: string;
  @ApiProperty({ description: 'Họ và tên' }) fullName!: string;
  @ApiProperty({ description: 'Mã định danh học vụ' }) loginCode!: string;
  @ApiProperty({ description: 'Email tổ chức' }) email!: string;
  @ApiProperty({ enum: ['admin', 'instructor', 'student'] }) role!: user_role;
}

export class LoginResponseDto {
  @ApiProperty({ description: 'Mã phiên dùng cho header Authorization' })
  accessToken!: string;

  @ApiProperty({ example: 'Bearer' })
  tokenType!: string;

  @ApiProperty({ description: 'Thời điểm phiên hết hiệu lực' })
  expiresAt!: Date;

  @ApiProperty({
    enum: ['full', 'password_change_only'],
    description: 'password_change_only: phiên tạm thời chỉ để kích hoạt mật khẩu lần đầu',
  })
  scope!: SessionScope;

  @ApiProperty({ description: 'Bắt buộc đổi mật khẩu trước khi làm việc khác' })
  mustChangePassword!: boolean;

  @ApiProperty({
    description:
      'Mã màn hình cần mở tiếp: SCR-AD-01 với Quản trị viên, SCR-02 với Giảng viên và Sinh viên, SCR-01 khi phải kích hoạt mật khẩu',
    example: 'SCR-02',
  })
  nextScreen!: string;

  @ApiProperty({ type: AuthenticatedUserDto })
  user!: AuthenticatedUserDto;
}
