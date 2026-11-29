/**
 * Dữ liệu mẫu cho môi trường phát triển — KHÔNG dùng cho môi trường thật.
 *
 * Mục đích: có đủ tài khoản ở MỌI trạng thái mà `FC.AUTH.DNH` phải xử lý, để
 * thử tay và chạy kiểm thử mà không phải tự dựng dữ liệu mỗi lần.
 *
 * Chạy: npm run seed
 */
import {
  PrismaClient,
  catalog_status,
  class_status,
  enrollment_status,
  user_role,
  user_status,
} from '@prisma/client';
import * as argon2 from 'argon2';
import { randomUUID } from 'node:crypto';
import {
  AI_FLAG_DISPLAY,
  AI_FLAG_KEYS,
  QUOTA_KEYS,
  QUOTA_SPECS,
} from '../src/common/config-keys';
import { NOTIFICATION_LINK, NOTIFICATION_TYPES } from '../src/common/notification-types';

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

/**
 * Chương mẫu của môn IT3080 — `FC.LMSC.DMC`.
 *
 * Có một chương ĐANG ẨN có chủ đích: màn danh mục phải hiển thị được cả chương
 * ẩn (làm mờ), và các phân hệ AI phải loại nó khỏi danh sách chọn. Không có
 * chương ẩn nào trong dữ liệu mẫu thì nhánh đó không bao giờ được thử tay.
 */
const SEED_TOPICS = [
  { code: 'C01', name: 'Tổng quan về mạng máy tính', status: catalog_status.active },
  { code: 'C02', name: 'Tầng liên kết dữ liệu', status: catalog_status.active },
  { code: 'C03', name: 'Tầng mạng và định tuyến IP', status: catalog_status.active },
  { code: 'C09', name: 'Chương cũ không còn dạy', status: catalog_status.hidden },
];

/** Lớp học phần mẫu. Khai ở phạm vi mô-đun để `resetToSample` biết cái nào là mẫu. */
const SEED_CLASSES = [
  { classCode: 'IT3080-01', name: 'Mạng máy tính 01', instructor: 'GV001', status: class_status.active },
  { classCode: 'IT3080-02', name: 'Mạng máy tính 02', instructor: 'GV002', status: class_status.ended },
];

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
    covers: 'CB.05 — điều hướng Giảng viên tới SCR-02; QLT.NL.01 — còn 1 lớp đang mở nên KHÔNG khóa được',
  },
  {
    loginCode: 'GV002',
    email: 'gv002@hust.edu.vn',
    fullName: 'Đỗ Thị Rảnh',
    role: user_role.instructor,
    status: user_status.active,
    mustChangePassword: false,
    tempPasswordDaysLeft: null,
    covers: 'FC.AUTH.QLT.TD.01 — Giảng viên chỉ còn lớp ĐÃ KẾT THÚC, khóa được',
  },
  {
    loginCode: '20236010',
    email: 'tuan.px20236010@sis.hust.edu.vn',
    fullName: 'Phạm Xuân Tuấn',
    role: user_role.student,
    status: user_status.active,
    mustChangePassword: false,
    tempPasswordDaysLeft: null,
    covers: 'Tài khoản của người thực hiện đồ án — dùng để thử tay phía Sinh viên',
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
    update: { name: 'Trường Công nghệ Thông tin và Truyền thông' },
    create: {
      id: randomUUID(),
      code: 'SOICT',
      name: 'Trường Công nghệ Thông tin và Truyền thông',
    },
  });

  const passwordHash = await argon2.hash(DEV_PASSWORD, { type: argon2.argon2id });

  await resetToSample();

  for (const a of ACCOUNTS) {
    await prisma.user_accounts.upsert({
      where: { login_code: a.loginCode },
      update: {
        // Chạy lại seed thì đưa tài khoản về đúng trạng thái mẫu, kể cả khi
        // đã bị thử nghiệm làm đổi. Phải ghi lại ĐỦ các trường mẫu — thiếu
        // `full_name` thì tên do bộ thử sửa còn nguyên ở lần chạy sau.
        full_name: a.fullName,
        email: a.email,
        role: a.role,
        department_id: department.id,
        status: a.status,
        must_change_password: a.mustChangePassword,
        password_hash: passwordHash,
        temp_password_expires_at: expiryOf(a),
        password_changed_at: activatedAtOf(a),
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
        password_changed_at: activatedAtOf(a),
      },
    });
  }

  // Lớp học phần cho FC.AUTH.QLT.NL.01: khóa tài khoản Giảng viên bị chặn khi
  // giảng viên đó còn đứng tên lớp ĐANG HOẠT ĐỘNG. Cần dữ liệu thật ở cả hai
  // phía — một lớp đang mở và một lớp đã kết thúc — mới phân biệt được phép lọc
  // theo trạng thái có đúng hay chỉ tình cờ đúng.
  // Gỡ cờ hiện hành của mọi học kỳ TRƯỚC khi dựng lại học kỳ mẫu. Bộ thử danh
  // mục có chuyển cờ sang một học kỳ khác rồi xóa học kỳ đó, nên không gỡ trước
  // thì sau seed hệ thống không còn học kỳ hiện hành nào — sai trạng thái mẫu.
  await prisma.semesters.updateMany({ where: { is_current: true }, data: { is_current: false } });

  const semester = await prisma.semesters.upsert({
    where: { code: '2025.1' },
    // `update` phải ghi lại ĐỦ các trường mẫu, không để trống: seed là lệnh đưa
    // CSDL về đúng trạng thái mẫu, không phải lệnh "tạo nếu chưa có".
    update: {
      name: 'Học kỳ 1 năm học 2025-2026',
      start_date: new Date('2025-09-01'),
      end_date: new Date('2026-01-31'),
      is_current: true,
    },
    create: {
      id: randomUUID(),
      code: '2025.1',
      name: 'Học kỳ 1 năm học 2025-2026',
      start_date: new Date('2025-09-01'),
      end_date: new Date('2026-01-31'),
      is_current: true,
    },
  });

  const course = await prisma.courses.upsert({
    where: { code: 'IT3080' },
    update: { name: 'Mạng máy tính', credits: 3, department_id: department.id },
    create: {
      id: randomUUID(),
      department_id: department.id,
      code: 'IT3080',
      name: 'Mạng máy tính',
      credits: 3,
    },
  });

  const instructors = await prisma.user_accounts.findMany({
    where: { login_code: { in: ['GV001', 'GV002'] } },
    select: { id: true, login_code: true },
  });
  const instructorId = (loginCode: string): string =>
    instructors.find((i) => i.login_code === loginCode)!.id;

  // Bốn cờ AI cấp lớp phải BẬT: `FC.LMSC.MLH.CB.02` quy định lớp mở ra là dùng
  // được ngay, và `ClassesService.open` đặt mặc định đúng như vậy. Để trống thì
  // CSDL áp mặc định `false` của cột, và lớp mẫu sẽ trông như đã bị Quản trị
  // viên tắt hết AI — khác hẳn lớp mở bằng luồng thật.
  const aiAllOn = {
    ai_tutor_enabled: true,
    ai_essay_enabled: true,
    ai_quiz_enabled: true,
    ai_path_enabled: true,
  };

  for (const c of SEED_CLASSES) {
    await prisma.course_classes.upsert({
      where: { semester_id_class_code: { semester_id: semester.id, class_code: c.classCode } },
      update: { instructor_id: instructorId(c.instructor), status: c.status, ...aiAllOn },
      create: {
        ...aiAllOn,
        id: randomUUID(),
        semester_id: semester.id,
        course_id: course.id,
        instructor_id: instructorId(c.instructor),
        class_code: c.classCode,
        name: c.name,
        status: c.status,
      },
    });
  }

  // Chương mẫu của môn IT3080, do giảng viên đang phụ trách lớp tạo ra — đúng
  // như `BR.DMC.01` quy định (chỉ giảng viên dạy môn mới khai được chương).
  for (const [index, t] of SEED_TOPICS.entries()) {
    await prisma.course_topics.upsert({
      where: { course_id_code: { course_id: course.id, code: t.code } },
      update: { name: t.name, order_no: index + 1, status: t.status },
      create: {
        id: randomUUID(),
        course_id: course.id,
        code: t.code,
        name: t.name,
        order_no: index + 1,
        created_by: instructorId('GV001'),
        status: t.status,
      },
    });
  }

  // Thông báo nội bộ mẫu — `FC.LMSC.KGL.TD.02`.
  //
  // Dựng lại đúng những thông báo mà luồng thật đã sinh ra: mở lớp thì giảng
  // viên được phân công nhận `CLASS_ASSIGNED` (`FC.LMSC.MLH.CB.07`), lớp chuyển
  // Đã kết thúc thì nhận `CLASS_ENDED` (`TD.02`). Seed tạo lớp bằng cách ghi
  // thẳng CSDL nên không đi qua đoạn mã gửi thông báo; không dựng lại thì chuông
  // trên `SCR-02` trống trơn khi demo, và nhánh đã-đọc / chưa-đọc không thử được.
  for (const c of SEED_CLASSES) {
    const cls = await prisma.course_classes.findFirstOrThrow({
      where: { class_code: c.classCode },
      select: { id: true, name: true },
    });

    await prisma.notifications.create({
      data: {
        id: randomUUID(),
        recipient_id: instructorId(c.instructor),
        class_id: cls.id,
        type: NOTIFICATION_TYPES.CLASS_ASSIGNED,
        title: 'Bạn được phân công phụ trách lớp học phần mới',
        content:
          `Bạn vừa được phân công phụ trách lớp ${c.classCode} — ${cls.name} ` +
          `(học kỳ ${semester.code}). Mở không gian lớp để tải học liệu và bắt đầu giảng dạy.`,
        link_target: NOTIFICATION_LINK.classWorkspace(cls.id),
      },
    });

    if (c.status === class_status.ended) {
      // Một dòng ĐÃ ĐỌC có chủ đích: giao diện phải phân biệt được hai trạng
      // thái, và bộ đếm chưa đọc phải không tính dòng này.
      await prisma.notifications.create({
        data: {
          id: randomUUID(),
          recipient_id: instructorId(c.instructor),
          class_id: cls.id,
          type: NOTIFICATION_TYPES.CLASS_ENDED,
          title: 'Lớp học phần đã kết thúc',
          content:
            `Lớp ${c.classCode} — ${cls.name} đã chuyển sang trạng thái Đã kết thúc. ` +
            `Bạn và sinh viên vẫn xem được học liệu và sổ điểm.`,
          link_target: NOTIFICATION_LINK.classWorkspace(cls.id),
          is_read: true,
          read_at: new Date(Date.now() - DAY_MS),
        },
      });
    }
  }

  // Tám dòng cấu hình hệ thống — `FC.LMSC.CHH`.
  //
  // Phải có dòng THẬT trong CSDL chứ không dựa vào giá trị mặc định trong mã:
  // màn `SCR-AD-03` hiển thị cả thời điểm sửa gần nhất và người sửa, và bộ thử
  // cấu hình cần một giá trị trước để so với giá trị sau.
  const adminId = (
    await prisma.user_accounts.findFirstOrThrow({
      where: { login_code: 'ADMIN01' },
      select: { id: true },
    })
  ).id;

  for (const key of AI_FLAG_KEYS) {
    await prisma.system_configs.upsert({
      where: { config_key: key },
      // Về đúng trạng thái mẫu: BẬT, phạm vi toàn trường. Bộ thử có chuyển sang
      // phạm vi lớp cụ thể nên phải ghi lại cả `scope_mode`.
      update: {
        display_name: AI_FLAG_DISPLAY[key],
        config_value: 'true',
        scope_mode: 'ALL',
        updated_by: adminId,
      },
      create: {
        config_key: key,
        display_name: AI_FLAG_DISPLAY[key],
        config_value: 'true',
        scope_mode: 'ALL',
        updated_by: adminId,
      },
    });
  }

  for (const key of QUOTA_KEYS) {
    const spec = QUOTA_SPECS[key];
    await prisma.system_configs.upsert({
      where: { config_key: key },
      update: {
        display_name: spec.displayName,
        config_value: String(spec.default),
        scope_mode: 'ALL',
        updated_by: adminId,
      },
      create: {
        config_key: key,
        display_name: spec.displayName,
        config_value: String(spec.default),
        scope_mode: 'ALL',
        updated_by: adminId,
      },
    });
  }

  // Ghi danh sinh viên vào lớp.
  //
  // `FC.LMSC.GDS` (màn hình quản lý danh sách sinh viên) nằm ngoài phạm vi GR2
  // — xem `docs/_shared/sprint-roadmap2.md` Mục 0. Nhưng DỮ LIỆU ghi danh thì
  // bắt buộc phải có: mọi màn phía sinh viên đều hỏi "sinh viên này thuộc lớp
  // nào" — không gian lớp, hỏi trợ giảng, làm bài thi, nộp tự luận, lộ trình
  // học. Thiếu bảng này thì phía sinh viên trống trơn khi demo.
  const students = await prisma.user_accounts.findMany({
    where: { role: user_role.student },
    select: { id: true, login_code: true },
  });
  const openClass = await prisma.course_classes.findFirstOrThrow({
    where: { class_code: 'IT3080-01' },
    select: { id: true },
  });

  for (const student of students) {
    await prisma.class_enrollments.upsert({
      where: {
        class_id_student_id: { class_id: openClass.id, student_id: student.id },
      },
      update: { status: enrollment_status.studying, withdrawn_at: null },
      create: {
        id: randomUUID(),
        class_id: openClass.id,
        student_id: student.id,
        status: enrollment_status.studying,
      },
    });
  }

  // Cột đếm này là số liệu dẫn xuất, nhưng màn danh sách lớp đọc thẳng nó nên
  // phải khớp với số bản ghi ghi danh thật.
  await prisma.course_classes.update({
    where: { id: openClass.id },
    data: { current_enrollment: students.length },
  });

  console.log(`Đã dựng ${ACCOUNTS.length} tài khoản mẫu, mật khẩu chung: ${DEV_PASSWORD}\n`);
  for (const a of ACCOUNTS) {
    console.log(`  ${a.loginCode.padEnd(10)} ${a.role.padEnd(11)} ${a.status.padEnd(19)} ${a.covers}`);
  }
  console.log(`\nLớp học phần: ${SEED_CLASSES.map((c) => `${c.classCode} (${c.instructor}, ${c.status})`).join(' · ')}`);
  console.log(`Ghi danh: ${students.length} sinh viên vào lớp IT3080-01`);
  console.log(
    `Chương môn IT3080: ${SEED_TOPICS.map((t) => `${t.code}${t.status === catalog_status.hidden ? ' (ẩn)' : ''}`).join(' · ')}`,
  );
}

/**
 * Dọn mọi thứ phát sinh ngoài bộ dữ liệu mẫu.
 *
 * Seed là lệnh **đưa CSDL về đúng trạng thái mẫu**, không phải "tạo nếu chưa
 * có". Bộ kiểm thử tạo thêm tài khoản, lớp học phần, học kỳ, môn học và thông
 * báo; không dọn thì lần chạy thứ hai sai số liệu và báo trùng mã. Đã gặp bốn
 * lần cùng loại lỗi này, nên dọn tường minh ở MỘT chỗ thay vì vá từng bảng.
 *
 * Thứ tự xóa đi theo chiều phụ thuộc khóa ngoại: con trước, cha sau. Đổi thứ tự
 * là vỡ ràng buộc.
 *
 * Xóa cả nhật ký kiểm toán của các bản ghi đó là chấp nhận được Ở ĐÂY: đây là
 * lệnh dựng dữ liệu cho máy phát triển, không phải đường chạy của sản phẩm
 * (`BR-12` cấm sửa nhật ký trong vận hành thật, và không có điểm cuối nào làm
 * việc này).
 */

/**
 * Xóa sạch toàn bộ vector trong Qdrant trước khi reset `course_materials`.
 *
 * Không phân biệt lớp mẫu hay không — `course_materials.deleteMany({})` xóa
 * TOÀN BỘ bảng, nên vector tương ứng cũng phải sạch toàn bộ, không chỉ phần
 * ngoài mẫu. Mất kết nối Qdrant thì chỉ cảnh báo và seed tiếp tục — đây là lệnh
 * dựng dữ liệu máy phát triển, không chặn tiến độ vì một dịch vụ phụ offline.
 */
async function wipeVectorStore(): Promise<void> {
  const qdrantUrl = process.env.QDRANT_URL ?? 'http://localhost:6333';
  try {
    const res = await fetch(`${qdrantUrl}/collections/tgar_chunks/points/delete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filter: {} }),
    });
    if (!res.ok && res.status !== 404) {
      console.warn(`Không dọn được Qdrant (HTTP ${res.status}) — vector cũ có thể còn sót lại.`);
    }
  } catch (error) {
    console.warn('Không kết nối được Qdrant để dọn vector cũ trước khi seed.', error);
  }
}

async function resetToSample(): Promise<void> {
  const sampleAccountCodes = ACCOUNTS.map((a) => a.loginCode);
  const sampleClassCodes = SEED_CLASSES.map((c) => c.classCode);

  // Dọn vector TRƯỚC khi xóa `course_materials` bằng SQL thẳng (không qua
  // `remove()`/`replaceVersion()` nên không publish job `tgar.revoke`) — không
  // làm bước này thì vector của lần seed trước thành "mồ côi": `material_id`
  // không còn tồn tại trong Postgres nhưng vẫn còn trong Qdrant, khiến Trợ
  // giảng ảo trích dẫn từ tài liệu KHÔNG CÒN LÀ học liệu chính thức của lớp.
  // Phát hiện thật 2026-11-28: 11/15 vector trong lớp mẫu là rác kiểu này.
  await wipeVectorStore();

  // Bảng phái sinh — bộ mẫu không tạo bản ghi nào, nên xóa sạch là về đúng mẫu.
  await prisma.notifications.deleteMany({});
  await prisma.class_enrollments.deleteMany({});
  await prisma.course_materials.deleteMany({});
  await prisma.outcome_assessments.deleteMany({});
  await prisma.topic_outcomes.deleteMany({});
  await prisma.course_topics.deleteMany({
    where: { code: { notIn: SEED_TOPICS.map((t) => t.code) } },
  });
  await prisma.course_outcomes.deleteMany({});
  await prisma.course_syllabi.deleteMany({});
  await prisma.assessment_components.deleteMany({});
  await prisma.system_config_class_scopes.deleteMany({});
  await prisma.user_sessions.deleteMany({});

  // Lớp học phần ngoài mẫu.
  await prisma.course_classes.deleteMany({
    where: { class_code: { notIn: sampleClassCodes } },
  });

  // Tài khoản ngoài mẫu — phải sau khi đã dọn lớp (lớp trỏ tới giảng viên).
  const extraAccounts = await prisma.user_accounts.findMany({
    where: { login_code: { notIn: sampleAccountCodes } },
    select: { id: true },
  });
  if (extraAccounts.length > 0) {
    const ids = extraAccounts.map((a) => a.id);
    await prisma.audit_logs.deleteMany({ where: { actor_id: { in: ids } } });
    await prisma.audit_logs.deleteMany({ where: { target_id: { in: ids } } });
    await prisma.user_accounts.deleteMany({ where: { id: { in: ids } } });
    console.log(`Đã dọn ${ids.length} tài khoản ngoài danh sách mẫu.`);
  }

  // Danh mục ngoài mẫu — sau cùng, vì lớp và tài khoản đều trỏ tới chúng.
  await prisma.courses.deleteMany({ where: { code: { notIn: ['IT3080'] } } });
  await prisma.semesters.deleteMany({ where: { code: { notIn: ['2025.1'] } } });
  await prisma.departments.deleteMany({ where: { code: { notIn: ['SOICT'] } } });
}

/**
 * Mốc tự đặt mật khẩu cá nhân.
 *
 * Tài khoản *Đang hoạt động* mà không còn cờ bắt buộc đổi mật khẩu nghĩa là đã
 * tự kích hoạt xong, nên phải có mốc này. `FC.AUTH.QLT.TD.02` đọc đúng mốc đó
 * để quyết định mở khóa thì trả về *Đang hoạt động* hay *Chờ kích hoạt* — để
 * trống sẽ khiến tài khoản bình thường bị đẩy về Chờ kích hoạt sau khi mở khóa.
 */
function activatedAtOf(a: SeedAccount): Date | null {
  return a.status === user_status.active && !a.mustChangePassword
    ? new Date(Date.now() - 30 * DAY_MS)
    : null;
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
