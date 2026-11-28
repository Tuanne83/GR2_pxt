import { Injectable } from '@nestjs/common';
import { randomInt } from 'node:crypto';

/**
 * Sinh mật khẩu khởi tạo tạm thời — `FC.AUTH.QLT.CB.05`, độ dài 12 ký tự.
 *
 * Bộ ký tự đã bỏ các cặp dễ đọc lẫn (`0`/`O`, `1`/`l`/`I`) vì chuỗi này được
 * Quản trị viên đọc hoặc gõ lại khi bàn giao cho người dùng — đọc nhầm một ký
 * tự là người dùng không đăng nhập được và lại phải xin cấp lại.
 *
 * Dùng `randomInt` của `node:crypto` thay vì `Math.random()`: đây là thông tin
 * đăng nhập, không phải số ngẫu nhiên để trang trí.
 */
@Injectable()
export class TempPasswordService {
  /** `FC.AUTH.QLT.CB.05`: hộp thoại sinh sẵn chuỗi 12 ký tự. */
  static readonly LENGTH = 12;

  private static readonly UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  private static readonly LOWER = 'abcdefghijkmnpqrstuvwxyz';
  private static readonly DIGIT = '23456789';
  private static readonly SYMBOL = '@#$%&*!?';

  generate(): string {
    const pools = [
      TempPasswordService.UPPER,
      TempPasswordService.LOWER,
      TempPasswordService.DIGIT,
      TempPasswordService.SYMBOL,
    ];

    // Mỗi nhóm góp ít nhất một ký tự, phần còn lại rút từ nhóm gộp — để chuỗi
    // sinh ra không tình cờ rơi vào dạng toàn chữ thường.
    const chars = pools.map((pool) => pick(pool));
    const all = pools.join('');
    while (chars.length < TempPasswordService.LENGTH) {
      chars.push(pick(all));
    }

    return shuffle(chars).join('');
  }
}

function pick(pool: string): string {
  return pool[randomInt(pool.length)];
}

function shuffle(chars: string[]): string[] {
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars;
}
