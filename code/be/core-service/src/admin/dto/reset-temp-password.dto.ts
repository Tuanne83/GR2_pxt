import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

/**
 * Xác nhận đặt lại mật khẩu tạm — `FC.AUTH.QLT.CB.05`.
 *
 * Chuỗi mật khẩu luôn do giao diện gửi lên, kể cả khi Quản trị viên không sửa:
 * hộp thoại đã nhận chuỗi tự sinh từ `GET /admin/accounts/temp-password` và cho
 * phép *Sinh lại* / *Sao chép* / sửa tay, nên bên nào đang hiển thị thì bên đó
 * gửi — tránh cảnh máy chủ tự sinh một chuỗi KHÁC chuỗi Quản trị viên vừa sao
 * chép đi bàn giao.
 *
 * Độ dài để `MaxLength(64)` chặn ở tầng xác thực đầu vào, nhưng khoảng hợp lệ
 * 9–64 và luật không khoảng trắng vẫn xét trong tầng nghiệp vụ để trả đúng
 * `E-AU-03` theo `NL.02` thay vì lỗi xác thực chung.
 */
export class ResetTempPasswordDto {
  @ApiProperty({
    description: 'Mật khẩu tạm bàn giao cho người dùng — 9 đến 64 ký tự, không chứa khoảng trắng',
    maxLength: 64,
    example: 'Tam@2026xyz1',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  tempPassword!: string;
}

/** Mật khẩu tạm do máy chủ gợi ý — `FC.AUTH.QLT.05`, nút *Sinh lại*. */
export class SuggestedTempPasswordDto {
  @ApiProperty({
    description: 'Chuỗi 12 ký tự chưa gán cho tài khoản nào. Bấm *Sinh lại* thì gọi lại điểm cuối.',
    example: 'Tam@2026xyz1',
  })
  tempPassword!: string;
}

/** Kết quả đặt lại mật khẩu tạm — `FC.AUTH.QLT.CB.07`. */
export class ResetTempPasswordResultDto {
  @ApiProperty({ example: 'Đã đặt lại mật khẩu tạm thành công cho tài khoản 20210001!' })
  message!: string;

  @ApiProperty({ description: 'Mã định danh của tài khoản vừa đặt lại' })
  loginCode!: string;

  @ApiProperty({ description: 'Hạn hiệu lực mới của mật khẩu tạm — 30 ngày kể từ lúc đặt lại' })
  tempPasswordExpiresAt!: Date;

  @ApiProperty({ description: 'Số phiên đang mở của tài khoản đích đã bị thu hồi' })
  revokedSessions!: number;
}
