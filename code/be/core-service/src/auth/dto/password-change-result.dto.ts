import { ApiProperty } from '@nestjs/swagger';
import { SessionScope } from '../auth.types';

/** Kết quả đổi mật khẩu — `FC.AUTH.DMK.CB.05` và `TD.01`. */
export class PasswordChangeResultDto {
  @ApiProperty({
    description: 'Câu thông báo thành công, đúng nguyên văn tài liệu',
    example: 'Kích hoạt tài khoản và đổi mật khẩu thành công!',
  })
  message!: string;

  @ApiProperty({
    description:
      'Mã phiên mới. Ở luồng kích hoạt lần đầu, phiên tạm được nâng thành phiên chính thức nên ' +
      'giao diện phải thay mã cũ bằng mã này. Ở luồng đổi mật khẩu định kỳ, trường này để trống ' +
      'vì phiên hiện tại giữ nguyên.',
    required: false,
  })
  accessToken?: string;

  @ApiProperty({ enum: ['full', 'password_change_only'] })
  scope!: SessionScope;

  @ApiProperty({
    description: 'Mã màn hình cần mở tiếp. Luồng đổi mật khẩu định kỳ để trống (chỉ đóng hộp thoại).',
    required: false,
    example: 'SCR-02',
  })
  nextScreen?: string;

  @ApiProperty({ description: 'Số phiên trên thiết bị khác đã bị thu hồi' })
  revokedOtherSessions!: number;
}
