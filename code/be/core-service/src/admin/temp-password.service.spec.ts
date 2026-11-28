import { PasswordService } from '../auth/password.service';
import { TempPasswordService } from './temp-password.service';

/**
 * Mật khẩu tạm sinh ra phải LUÔN đạt `BR-04`, không phải thường thường là đạt.
 *
 * Phép thử qua HTTP chỉ chạm được một chuỗi mỗi lần, nên một lần sinh lệch luật
 * (ví dụ bộ ký tự lỡ thiếu, hoặc độ dài tính sai) sẽ lọt. Ở đây lặp nhiều lần
 * để bắt đúng loại lỗi đó.
 */
describe('TempPasswordService', () => {
  const service = new TempPasswordService();
  const passwords = new PasswordService();
  const chuoiSinhRa = Array.from({ length: 300 }, () => service.generate());

  it('luôn dài đúng 12 ký tự theo CB.05', () => {
    for (const chuoi of chuoiSinhRa) {
      expect(chuoi).toHaveLength(TempPasswordService.LENGTH);
    }
  });

  it('luôn đạt luật mật khẩu BR-04, dùng được ngay làm mật khẩu tạm', () => {
    for (const chuoi of chuoiSinhRa) {
      expect(passwords.isValidNewPassword(chuoi)).toBe(true);
    }
  });

  it('không chứa ký tự dễ đọc lẫn khi Quản trị viên bàn giao', () => {
    for (const chuoi of chuoiSinhRa) {
      expect(chuoi).not.toMatch(/[0O1lI]/);
    }
  });

  it('mỗi lần bấm Sinh lại ra một chuỗi khác', () => {
    expect(new Set(chuoiSinhRa).size).toBe(chuoiSinhRa.length);
  });
});
