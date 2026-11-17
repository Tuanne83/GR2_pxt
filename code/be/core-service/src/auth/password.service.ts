import { Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';

/**
 * Băm và đối chiếu mật khẩu.
 *
 * `MD.AUTH` Mục 5 (Yêu cầu đặc biệt) buộc mật khẩu phải được mã hóa MỘT CHIỀU
 * trước khi lưu, không bao giờ lưu hay hiển thị lại dạng văn bản thuần.
 */
@Injectable()
export class PasswordService {
  /** Độ dài hợp lệ theo `BR-04` của `MD.AUTH`: từ 9 đến 64 ký tự, không chứa khoảng trắng. */
  static readonly MIN_LENGTH = 9;
  static readonly MAX_LENGTH = 64;

  hash(plain: string): Promise<string> {
    return argon2.hash(plain, { type: argon2.argon2id });
  }

  /**
   * Đối chiếu mật khẩu. Trả về `false` khi bản băm trong CSDL bị hỏng hoặc sai
   * định dạng, thay vì ném lỗi — để luồng đăng nhập vẫn trả đúng `E-AU-01`
   * (`BR-05`: không tiết lộ trường nào sai).
   */
  async verify(hash: string, plain: string): Promise<boolean> {
    try {
      return await argon2.verify(hash, plain);
    } catch {
      return false;
    }
  }

  /** Kiểm tra mật khẩu mới có đạt `BR-04` không. Dùng chung với `FC.AUTH.DMK`. */
  isValidNewPassword(plain: string): boolean {
    return (
      plain.length >= PasswordService.MIN_LENGTH &&
      plain.length <= PasswordService.MAX_LENGTH &&
      !/\s/.test(plain)
    );
  }
}
