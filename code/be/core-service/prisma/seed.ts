/**
 * Dữ liệu mẫu cho môi trường phát triển — KHÔNG dùng cho môi trường thật.
 *
 * Mục đích: có đủ tài khoản ở MỌI trạng thái mà `FC.AUTH.DNH` phải xử lý, để
 * thử tay và chạy kiểm thử mà không phải tự dựng dữ liệu mỗi lần.
 *
 * Chạy: npm run seed
 */
import { PrismaClient, user_role, user_status } from '@prisma/client';
import * as argon2 from 'argon2';
import { randomUUID } from 'node:crypto';

const prisma = new PrismaClient();

/** Mật khẩu dùng chung cho mọi tài khoản mẫu — đạt BR-04 (9–64 ký tự, không khoảng trắng). */
const DEV_PASSWORD = 'MatKhau@2026';

const DAY_MS = 24 * 3600 * 1000;

interface SeedAccount {
  loginCode: string;
  email: string;
  fullName: string;
  role: user_role;
  status: user_status;
  mustChangePassword: boolean;
  /** Số ngày tính từ hôm nay tới lúc mật khẩu tạm hết hạn. Âm = đã quá hạn. */
  tempPasswordDaysLeft: number | null;
  /** Nhánh nào của FC.AUTH.DNH được tài khoản này dùng để thử. */
  covers: string;
}

const ACCOUNTS: SeedAccount[] = [
  {
    loginCode: 'ADMIN01',
    email: 'admin01@hust.edu.vn',
    fullName: 'Quản trị viên Hệ thống',
    role: user_role.admin,
    status: user_status.active,
    mustChangePassword: false,
    tempPasswordDaysLeft: null,
    covers: 'CB.05 — điều hướng Quản trị viên tới SCR-AD-01',
  },
  {
    loginCode: 'GV001',
    email: 'gv001@hust.edu.vn',
    fullName: 'Nguyễn Văn Giảng',
    role: user_role.instructor,
    status: user_status.active,
    mustChangePassword: false,
    tempPasswordDaysLeft: null,
    covers: 'CB.05 — điều hướng Giảng viên tới SCR-02',
  },
  {
    loginCode: '20210001',
    email: 'sv210001@sis.hust.edu.vn',
    fullName: 'Trần Thị Sinh',
    role: user_role.student,
    status: user_status.active,
    mustChangePassword: false,
    tempPasswordDaysLeft: null,
    covers: 'CB.05 — điều hướng Sinh viên tới SCR-02; NL.04 khi gọi điểm cuối của Admin',
  },
  {
    loginCode: '20210002',
    email: 'sv210002@sis.hust.edu.vn',
    fullName: 'Lê Văn Chờ',
    role: user_role.student,
    status: user_status.pending_activation,
    mustChangePassword: true,
    tempPasswordDaysLeft: 20,
    covers: 'TD.01 — Chờ kích hoạt còn hạn, cấp phiên tạm chỉ đổi mật khẩu',
  },
  {
    loginCode: '20210003',
    email: 'sv210003@sis.hust.edu.vn',
    fullName: 'Phạm Thị Quá Hạn',
    role: user_role.student,
    status: user_status.pending_activation,
    mustChangePassword: true,
    tempPasswordDaysLeft: -1,
    covers: 'NL.03 / E-AU-02 — mật khẩu tạm quá hạn 30 ngày',
  },
  {
    loginCode: '20210004',
    email: 'sv210004@sis.hust.edu.vn',
    fullName: 'Hoàng Văn Khóa',
    role: user_role.student,
    status: user_status.locked,
    mustChangePassword: false,
    tempPasswordDaysLeft: null,
    covers: 'NL.03 / E-AU-02 — tài khoản Đã khóa',
  },
];

async function main(): Promise<void> {
  const department = await prisma.departments.upsert({
    where: { code: 'SOICT' },
    update: {},
    create: {
      id: randomUUID(),
      code: 'SOICT',
      name: 'Trường Công nghệ Thông tin và Truyền thông',
    },
  });

  const passwordHash = await argon2.hash(DEV_PASSWORD, { type: argon2.argon2id });

  for (const a of ACCOUNTS) {
    await prisma.user_accounts.upsert({
      where: { login_code: a.loginCode },
      update: {
        // Chạy lại seed thì đưa tài khoản về đúng trạng thái mẫu, kể cả khi
        // đã bị thử nghiệm làm đổi trạng thái.
        status: a.status,
        must_change_password: a.mustChangePassword,
        password_hash: passwordHash,
        temp_password_expires_at: expiryOf(a),
      },
      create: {
        id: randomUUID(),
        department_id: department.id,
        login_code: a.loginCode,
        email: a.email,
        password_hash: passwordHash,
        full_name: a.fullName,
        role: a.role,
        status: a.status,
        must_change_password: a.mustChangePassword,
        temp_password_expires_at: expiryOf(a),
      },
    });
  }

  // Phiên cũ của dữ liệu mẫu không còn ý nghĩa sau khi đặt lại mật khẩu.
  await prisma.user_sessions.deleteMany({});

  console.log(`Đã dựng ${ACCOUNTS.length} tài khoản mẫu, mật khẩu chung: ${DEV_PASSWORD}\n`);
  for (const a of ACCOUNTS) {
    console.log(`  ${a.loginCode.padEnd(10)} ${a.role.padEnd(11)} ${a.status.padEnd(19)} ${a.covers}`);
  }
}

function expiryOf(a: SeedAccount): Date | null {
  return a.tempPasswordDaysLeft === null
    ? null
    : new Date(Date.now() + a.tempPasswordDaysLeft * DAY_MS);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
