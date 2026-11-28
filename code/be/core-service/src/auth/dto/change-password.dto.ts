import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

/** Tự đổi mật khẩu định kỳ — `FC.AUTH.DMK.TD.01`, ba trường theo `FC.AUTH.DMK.02`..`04`. */
export class ChangePasswordDto {
  @ApiProperty({ description: 'Mật khẩu hiện tại' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  currentPassword!: string;

  @ApiProperty({ description: 'Mật khẩu cá nhân mới (9–64 ký tự, không khoảng trắng)' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  newPassword!: string;

  @ApiProperty({ description: 'Nhập lại mật khẩu mới để xác nhận' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  confirmPassword!: string;
}
