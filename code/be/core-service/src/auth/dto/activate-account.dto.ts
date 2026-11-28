import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

/**
 * Kích hoạt tài khoản lần đầu — `FC.AUTH.DMK.CB.02`.
 *
 * Không có ô *Mật khẩu hiện tại*: người dùng vừa nhập mật khẩu khởi tạo ở bước
 * đăng nhập nên không bắt nhập lại (`FC.AUTH.DMK.02` ghi rõ "Ẩn ở CB.01").
 *
 * Chú ý về giới hạn độ dài: `BR-04` nói mật khẩu hợp lệ là 9–64 ký tự, và chuỗi
 * 65 ký tự phải báo `E-AU-03`. Nếu chặn ngay ở tầng DTO thì lỗi trả về sẽ thành
 * mã hệ thống chứ không phải `E-AU-03`, nên ở đây chỉ đặt mức nới rộng để chặn
 * payload bất thường; việc xét 9–64 nằm trong tầng nghiệp vụ.
 */
export class ActivateAccountDto {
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
