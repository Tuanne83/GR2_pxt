// Chạy CHÍNH lớp API của giao diện (fe/src/api) trên Node, với vỏ bọc
// localStorage/sessionStorage thay cho trình duyệt. Mục đích: kiểm hợp đồng
// giữa fe/src/api và backend là thật, không phải kiểm lại backend.
class MemStore {
  #m = new Map();
  getItem(k) { return this.#m.has(k) ? this.#m.get(k) : null; }
  setItem(k, v) { this.#m.set(k, String(v)); }
  removeItem(k) { this.#m.delete(k); }
}
globalThis.localStorage = new MemStore();
globalThis.sessionStorage = new MemStore();

// Vỏ bọc cho đường tải tệp về (`downloadMaterial`): nó tạo thẻ <a> rồi bấm vào.
// Giữ lại thẻ cuối cùng để kiểm tên tệp — chỗ này hay sai vì tên tệp có dấu
// tiếng Việt, phải giải mã đúng header `Content-Disposition` theo RFC 5987.
let lastAnchor = null;
globalThis.URL.createObjectURL = () => 'blob:kiem-thu';
globalThis.URL.revokeObjectURL = () => {};
globalThis.document = {
  createElement: () => (lastAnchor = { href: '', download: '', click() {}, remove() {} }),
  body: { appendChild() {} },
};

const { auth, accounts, catalog, classes, config, materials, notifications, outcomes, session, topics, tutor, workspace } =
  await import('./.build/api.mjs');

let pass = 0, fail = 0;
const check = (label, ok, detail = '') => {
  if (ok) { console.log(`  OK   ${label}`); pass++; }
  else { console.log(`  SAI  ${label}${detail ? ' — ' + detail : ''}`); fail++; }
};
const expectCode = async (label, code, fn) => {
  try { await fn(); check(label, false, 'không ném lỗi'); }
  catch (e) { check(label, e?.code === code, `nhận ${e?.code ?? e}`); }
};

console.log('== Đăng nhập Quản trị viên (FC.AUTH.DNH) ==');
const admin = await auth.login({ identifier: 'ADMIN01', password: 'MatKhau@2026', remember: false });
check('đăng nhập thành công', admin.user.role === 'admin', admin.user.role);
check('phiên đầy đủ', admin.scope === 'full', admin.scope);
check('mã màn theo vai trò', admin.nextScreen === 'SCR-AD-01', admin.nextScreen);
check('mã phiên đã lưu', session.getToken() !== null);
check('không tích Ghi nhớ -> sessionStorage', localStorage.getItem('gr2.accessToken') === null);
check('đọc lại được người dùng', session.getCurrentUser()?.loginCode === 'ADMIN01');

console.log('== Màn Quản trị tài khoản (FC.AUTH.QLT) ==');
const list = await accounts.listAccounts();
check('lấy được danh sách', Array.isArray(list.items) && list.items.length > 0);
check('có thẻ thống kê', typeof list.stats.total === 'number', String(list.stats.total));
check('đếm riêng Sinh viên ĐANG HOẠT ĐỘNG', list.stats.activeStudents < list.stats.students,
  `active=${list.stats.activeStudents} / tổng=${list.stats.students}`);
check('tài khoản của người làm đồ án có trong danh sách',
  list.items.some((i) => i.loginCode === '20236010' && i.fullName === 'Phạm Xuân Tuấn'));
const filtered = await accounts.listAccounts({ role: 'instructor' });
check('lọc theo vai trò', filtered.items.every((i) => i.role === 'instructor'));
const empty = await accounts.listAccounts({ keyword: 'khong-ton-tai-tren-doi' });
check('không khớp -> danh sách rỗng', empty.items.length === 0 && empty.totalItems === 0);

const depts = await catalog.listDepartments();
check('lấy được danh mục Khoa/Viện', depts.length > 0 && depts[0].code === 'SOICT');
const { tempPassword } = await accounts.suggestTempPassword();
check('sinh mật khẩu tạm 12 ký tự', tempPassword.length === 12, tempPassword);

console.log('== Cấp phát tài khoản (FC.AUTH.CPT) ==');
const created = await accounts.createAccount({
  role: 'student', fullName: 'Kiểm Thử Giao Diện', loginCode: '20219500',
  email: 'sv219500@sis.hust.edu.vn', departmentId: depts[0].id,
  initialPassword: 'KhoiTao@2026fe',
});
check('tạo được tài khoản', created.loginCode === '20219500');
check('trạng thái Chờ kích hoạt', created.status === 'pending_activation', created.status);
await expectCode('trùng mã định danh -> E-AU-05', 'E-AU-05', () =>
  accounts.createAccount({ role: 'student', fullName: 'Trùng', loginCode: '20219500',
    email: 'khac@sis.hust.edu.vn', departmentId: depts[0].id, initialPassword: 'KhoiTao@2026z' }));
await expectCode('mật khẩu 8 ký tự -> E-AU-03', 'E-AU-03', () =>
  accounts.createAccount({ role: 'student', fullName: 'Ngắn', loginCode: '20219501',
    email: 'k2@sis.hust.edu.vn', departmentId: depts[0].id, initialPassword: 'Tam@2026' }));

console.log('== Danh mục học vụ (FC.LMSC.DMH) ==');
check('danh mục Khoa/Viện kèm số tham chiếu', typeof depts[0].referenceCount === 'number');
const semesters = await catalog.listSemesters();
check('lấy được danh mục Học kỳ', semesters.some((s) => s.code === '2025.1'));
check('đúng một học kỳ hiện hành', semesters.filter((s) => s.isCurrent).length === 1);
const courses = await catalog.listCourses();
check('lấy được danh mục Môn học', courses.some((c) => c.code === 'IT3080'));
check('môn học kèm số lớp đã mở', courses.find((c) => c.code === 'IT3080')?.classCount === 2);
check('lọc môn theo Khoa/Viện', (await catalog.listCourses({ departmentId: depts[0].id })).length > 0);

const newDept = await catalog.createDepartment({ code: 'fe-test', name: 'Khoa Kiểm Thử Giao Diện' });
check('mã Khoa/Viện được viết HOA', newDept.code === 'FE-TEST', newDept.code);
await expectCode('trùng mã danh mục -> E-LM-01', 'E-LM-01', () =>
  catalog.createDepartment({ code: 'SOICT', name: 'Trùng' }));
await expectCode('ngày kết thúc trước ngày bắt đầu -> E-LM-02', 'E-LM-02', () =>
  catalog.createSemester({ code: '2099.9', name: 'Sai ngày', startDate: '2026-06-30', endDate: '2026-02-01' }));
await expectCode('Khoa/Viện đã có dữ liệu -> E-LM-03', 'E-LM-03', () =>
  catalog.deleteDepartment(depts.find((d) => d.code === 'SOICT').id));
await catalog.deleteDepartment(newDept.id);
check('xóa được Khoa/Viện chưa ai dùng',
  !(await catalog.listDepartments()).some((d) => d.code === 'FE-TEST'));

console.log('== Lớp học phần (FC.LMSC.MLH) ==');
const instructors = await classes.listInstructors();
check('danh bạ giảng viên', instructors.some((i) => i.loginCode === 'GV001'));
check('kèm số lớp đang phụ trách', typeof instructors[0].activeClassCount === 'number');
const classList = await classes.listClasses();
check('lấy được danh sách lớp', classList.some((c) => c.classCode === 'IT3080-01'));
const seeded = classList.find((c) => c.classCode === 'IT3080-01');
check('suy Khoa/Viện từ môn học', seeded.departmentName.includes('Công nghệ Thông tin'));
check('lớp mẫu có 5 sinh viên', seeded.currentEnrollment === 5, String(seeded.currentEnrollment));
check('lọc lớp theo trạng thái',
  (await classes.listClasses({ status: 'ended' })).every((c) => c.status === 'ended'));

const sem = (await catalog.listSemesters())[0];
const course = (await catalog.listCourses({ keyword: 'IT3080' }))[0];
const gv002 = instructors.find((i) => i.loginCode === 'GV002');
const opened = await classes.openClass({
  semesterId: sem.id, courseId: course.id, classCode: 'IT3080-FE',
  name: 'Lớp kiểm thử giao diện', instructorId: gv002.id,
});
check('mở được lớp', opened.courseClass.classCode === 'IT3080-FE');
check('sĩ số mặc định 60', opened.courseClass.maxStudents === classes.MAX_STUDENTS_DEFAULT);
check('bật sẵn bốn phân hệ AI', opened.courseClass.aiTutorEnabled && opened.courseClass.aiPathEnabled);
await expectCode('trùng mã lớp trong cùng kỳ -> E-LM-04', 'E-LM-04', () =>
  classes.openClass({ semesterId: sem.id, courseId: course.id, classCode: 'IT3080-FE',
    name: 'Trùng', instructorId: gv002.id }));
await expectCode('hạ sĩ số dưới số đang học -> E-LM-05', 'E-LM-05', () =>
  classes.updateClass(seeded.id, { maxStudents: 1 }));
const ended = await classes.endClass(opened.courseClass.id);
check('kết thúc được lớp', ended.status === 'ended');
await classes.deleteClass(opened.courseClass.id);
check('xóa được lớp chưa phát sinh gì',
  !(await classes.listClasses()).some((c) => c.classCode === 'IT3080-FE'));
await expectCode('xóa lớp đã có sinh viên -> E-LM-03', 'E-LM-03', () =>
  classes.deleteClass(seeded.id));

console.log('== Danh mục chương (FC.LMSC.DMC) — Quản trị viên CHỈ XEM ==');
const topicList = await topics.listTopics(course.id);
check('lấy được danh mục chương', topicList.topics.length === 4, String(topicList.topics.length));
check('gồm cả chương đang ẩn', topicList.topics.some((t) => t.status === 'hidden'));
check('thứ tự liên tục từ 1',
  topicList.topics.every((t, i) => t.orderNo === i + 1));
check('Quản trị viên chỉ xem', topicList.canEdit === false);
await expectCode('Quản trị viên thêm chương -> E-LM-12', 'E-LM-12', () =>
  topics.createTopic(course.id, { code: 'CX9', name: 'Admin thêm' }));

console.log('== Cấu hình hệ thống (FC.LMSC.CHH) ==');
const cfg = await config.getSystemConfig();
check('đủ 4 công tắc AI', cfg.flags.length === 4, String(cfg.flags.length));
check('đủ 4 hạn mức', cfg.quotas.length === 4, String(cfg.quotas.length));
check('thăm dò đủ 9 nút dịch vụ', cfg.health.totalNodes === 9, String(cfg.health.totalNodes));
check('hạn mức kèm biên hợp lệ để chặn sớm ở ô nhập',
  cfg.quotas.every((q) => q.min >= 1 && q.max > q.min));
check('có khung nhật ký kiểm toán', Array.isArray(cfg.recentAudit));
const ragQuota = cfg.quotas.find((q) => q.key === 'QUOTA_RAG_PER_STUDENT_DAY');
check('hạn ngạch RAG mặc định 50, biên 1-500',
  ragQuota.value === 50 && ragQuota.min === 1 && ragQuota.max === 500);

const savedCfg = await config.saveSystemConfig({ MAX_AI_RETRY: 4, LIMIT_SUBMISSION_MB: 25 });
check('lưu được 2 hạn mức trong MỘT lượt', savedCfg.changedKeys.length === 2,
  savedCfg.changedKeys.join(','));
check('phản hồi kèm cấu hình mới', savedCfg.config.quotas.some((q) => q.key === 'MAX_AI_RETRY' && q.value === 4));
try {
  await config.saveSystemConfig({ LIMIT_TEXTBOOK_MB: 999 });
  check('hạn mức ngoài biên -> E-LM-08', false, 'không ném lỗi');
} catch (e) {
  check('hạn mức ngoài biên -> E-LM-08', e?.code === 'E-LM-08', String(e?.code));
  check('lỗi chỉ đúng ô cần bôi đỏ', e?.field === 'LIMIT_TEXTBOOK_MB', String(e?.field));
}
const health = await config.probeSystemHealth();
check('thăm dò lại được sức khỏe',
  health.nodes.find((n) => n.node === 'core-service')?.status === 'up');

console.log('== Dashboard của Quản trị viên (FC.LMSC.KGL) ==');
const adminDash = await workspace.getDashboard();
check('Quản trị viên thấy mọi lớp của kỳ', adminDash.classes.length === 2, String(adminDash.classes.length));
check('mặc định chọn học kỳ hiện hành',
  adminDash.semesters.find((s) => s.id === adminDash.selectedSemesterId)?.isCurrent === true);
check('không có câu trạng thái trống', adminDash.emptyMessage === null);
const classA = adminDash.classes.find((c) => c.classCode === 'IT3080-01');
check('thẻ lớp đủ mã môn và tín chỉ', classA.courseCode === 'IT3080' && classA.credits === 3);
check('thẻ lớp kèm huy hiệu 4 phân hệ AI', classA.activeAiModules.length === 4,
  classA.activeAiModules.join(','));
const adminWs = await workspace.getClassWorkspace(classA.id);
check('Quản trị viên xem được không gian lớp', adminWs.membership === 'admin', adminWs.membership);
check('nhưng KHÔNG được sửa', adminWs.canManage === false);

console.log('== Giảng viên: không gian lớp, kho học liệu, chuẩn đầu ra ==');
await auth.logout();
const gv = await auth.login({ identifier: 'GV001', password: 'MatKhau@2026', remember: false });
check('giảng viên đăng nhập, về SCR-02', gv.nextScreen === 'SCR-02', gv.nextScreen);
const gvDash = await workspace.getDashboard();
check('chỉ thấy lớp mình phụ trách', gvDash.classes.length === 1, String(gvDash.classes.length));
const gvWs = await workspace.getClassWorkspace(classA.id);
check('tư cách giảng viên phụ trách', gvWs.membership === 'instructor');
check('được quyền sửa', gvWs.canManage === true);
check('thấy đủ 5 sinh viên của lớp', gvWs.students.length === 5, String(gvWs.students.length));
check('có tab Báo cáo và Chuẩn đầu ra',
  gvWs.tabs.some((t) => t.key === 'bao-cao') && gvWs.tabs.some((t) => t.key === 'chuan-dau-ra'));
check('mọi tab đang khả dụng', gvWs.tabs.every((t) => t.available));

const matList = await materials.listMaterials(classA.id);
check('kho tài liệu mở được', matList.canManage === true);
check('kho rỗng lúc đầu', matList.totalActive === 0, String(matList.totalActive));
check('kèm giới hạn dung lượng động', matList.maxFileSizeMb === 50, String(matList.maxFileSizeMb));
check('kèm chương Đang dùng để chọn', matList.topicChoices.length === 3, String(matList.topicChoices.length));

const upFile = new File(['Ghi chú buổi học: ôn tập tầng liên kết dữ liệu.'], 'ghi-chú-buổi-1.txt', {
  type: 'text/plain',
});
const up = await materials.uploadMaterial(classA.id, {
  file: upFile,
  title: 'Ghi chú buổi 1',
  topicId: matList.topicChoices[0].id,
});
check('tải lên được tài liệu', up.material.versionNo === 1 && up.material.status === 'active');
check('gắn đúng chương', up.material.topicCode === 'C01', String(up.material.topicCode));
check('tệp .txt không lập chỉ mục', up.material.indexingStatus === 'khong_ap_dung');

await materials.downloadMaterial(up.material);
check('tải tệp về, giải mã đúng tên tệp có dấu', lastAnchor?.download === 'ghi-chú-buổi-1.txt',
  String(lastAnchor?.download));

const renamed = await materials.updateMaterial(up.material.id, { title: 'Ghi chú buổi 1 (đã sửa)' });
check('sửa được tiêu đề', renamed.material.title === 'Ghi chú buổi 1 (đã sửa)');
const unlinked = await materials.updateMaterial(up.material.id, { topicId: '' });
check('chuỗi rỗng nghĩa là bỏ gắn chương', unlinked.material.topicId === null);

const impact = await materials.getMaterialImpact(up.material.id);
check('ảnh hưởng chưa đo được thì trả null, KHÔNG phải 0',
  impact.tutorAnswers === null && impact.pathStages === null && impact.quizQuestions === null);
check('kèm ghi chú giải thích', impact.note.includes('CSDL riêng'));
await materials.removeMaterial(up.material.id);
check('gỡ được tài liệu',
  (await materials.listMaterials(classA.id)).totalActive === 0);

// Lấy mã môn từ chính không gian lớp: danh mục môn học là điểm cuối của Quản
// trị viên, giảng viên gọi sẽ bị chặn `E-AU-08`. Đây đúng là cách màn `SCR-03`
// phải làm — tab Chuẩn đầu ra chỉ có trong tay dữ liệu của lớp đang mở.
const courseId = gvWs.courseId;
check('không gian lớp có kèm mã môn học gốc', typeof courseId === 'string' && courseId.length > 0);
const outList = await outcomes.listOutcomes(courseId);
check('danh mục chuẩn đầu ra mở được', outList.canEdit === true);
check('kèm ghi chú phạm vi đếm tham chiếu', outList.referenceNote.includes('ba dịch vụ AI'));
const clo = await outcomes.createOutcome(courseId, {
  code: 'clo1',
  statementVi: 'Giải thích được nguyên lý hoạt động của các tầng trong mô hình OSI.',
  contributionLevel: 'I',
  bloomLevel: 'understand',
});
check('mã chuẩn tự viết hoa', clo.outcome.code === 'CLO1', clo.outcome.code);
check('nhập tay thì có hiệu lực ngay', clo.outcome.status === 'active' && clo.outcome.isManual === true);
await expectCode('trùng mã chuẩn -> E-LM-14', 'E-LM-14', () =>
  outcomes.createOutcome(courseId, {
    code: 'CLO1', statementVi: 'Trùng mã.', contributionLevel: 'R', bloomLevel: 'apply',
  }));
const hidden = await outcomes.hideOutcome(clo.outcome.id);
check('ẩn được chuẩn', hidden.outcome.status === 'hidden');
check('chuẩn ẩn vẫn nằm trong danh mục',
  (await outcomes.listOutcomes(courseId)).outcomes.some((o) => o.id === clo.outcome.id));
await outcomes.deleteOutcome(clo.outcome.id);
check('xóa được chuẩn chưa ai dùng',
  (await outcomes.listOutcomes(courseId)).outcomes.length === 0);

const noti = await notifications.listNotifications();
check('hộp thư có thông báo phân lớp',
  noti.items.some((n) => n.type === 'CLASS_ASSIGNED'), String(noti.items.length));
check('đường dẫn điều hướng là đường dẫn thật',
  noti.items[0].linkTarget?.startsWith('/classes/') === true, String(noti.items[0].linkTarget));
check('có bộ đếm chưa đọc', noti.unreadCount >= 1, String(noti.unreadCount));
const read = await notifications.markNotificationRead(noti.items[0].id);
check('đánh dấu đã đọc, bộ đếm giảm', read.markedCount === 1 && read.unreadCount === noti.unreadCount - 1);
const readAgain = await notifications.markNotificationRead(noti.items[0].id);
check('đọc lại không làm bộ đếm lệch', readAgain.markedCount === 0);
check('đánh dấu tất cả đã đọc', (await notifications.markAllNotificationsRead()).unreadCount === 0);

console.log('== Sinh viên: chỉ xem, và bị chặn khỏi lớp không ghi danh ==');
const classB = adminDash.classes.find((c) => c.classCode === 'IT3080-02');
await auth.logout();
await auth.login({ identifier: '20236010', password: 'MatKhau@2026', remember: false });
const svWs = await workspace.getClassWorkspace(classA.id);
check('sinh viên vào được lớp mình học', svWs.membership === 'student');
check('sinh viên chỉ xem', svWs.canManage === false);
check('sinh viên không có tab Báo cáo', svWs.tabs.every((t) => t.key !== 'bao-cao'));
await expectCode('lớp không ghi danh -> E-LM-07', 'E-LM-07', () =>
  workspace.getClassWorkspace(classB.id));
await expectCode('kho tài liệu lớp đó cũng chặn -> E-LM-07', 'E-LM-07', () =>
  materials.listMaterials(classB.id));
await expectCode('sinh viên không sửa cấu hình -> E-AU-08', 'E-AU-08', () =>
  config.saveSystemConfig({ MAX_AI_RETRY: 2 }));

console.log('== Đăng xuất rồi vào bằng tài khoản vừa cấp ==');
await auth.logout();
check('đăng xuất dọn sạch mã phiên', session.getToken() === null);

const first = await auth.login({ identifier: '20219500', password: 'KhoiTao@2026fe', remember: true });
check('buộc đổi mật khẩu lần đầu', first.mustChangePassword === true);
check('chỉ được phiên tạm', first.scope === 'password_change_only', first.scope);
check('tích Ghi nhớ -> localStorage', localStorage.getItem('gr2.accessToken') !== null);
const tempToken = session.getToken();

console.log('== Kích hoạt lần đầu (FC.AUTH.DMK) — chỗ dễ sai nhất ==');
await expectCode('phiên tạm chưa vào được màn quản trị', 'E-AU-08', () => accounts.listAccounts());
const activated = await auth.activateFirstPassword('CaNhanMoi@2026');
check('lên phiên đầy đủ', activated.scope === 'full', activated.scope);
check('mã phiên đã được THAY', session.getToken() !== tempToken);
const whoami = await auth.me();
check('mã mới dùng được ngay', whoami.scope === 'full' && whoami.loginCode === '20219500');
check('mã mới vẫn nằm đúng chỗ lưu cũ', localStorage.getItem('gr2.accessToken') === session.getToken());

console.log('== Chặn theo vai trò và lỗi nghiệp vụ ==');
await expectCode('Sinh viên gọi màn quản trị -> E-AU-08', 'E-AU-08', () => accounts.listAccounts());
await auth.logout();
await expectCode('sai mật khẩu -> E-AU-01', 'E-AU-01', () =>
  auth.login({ identifier: 'ADMIN01', password: 'SaiRoi@2026', remember: false }));
check('đăng nhập hỏng thì không lưu phiên', session.getToken() === null);
await expectCode('tài khoản đã khóa -> E-AU-02', 'E-AU-02', () =>
  auth.login({ identifier: '20210004', password: 'MatKhau@2026', remember: false }));

console.log('== Trợ giảng ảo (FC.TGAR.HDS) — hỏi đáp dạng luồng ==');
// Mục trước kết thúc bằng một lần đăng nhập THẤT BẠI, nên lúc này không có mã
// phiên hợp lệ — gọi `logout()` sẽ ném `E-AU-02`. Dọn phiên trực tiếp.
const roiPhien = async () => { try { await auth.logout(); } catch { session.clearSession?.(); } };
await roiPhien();
const sv = await auth.login({ identifier: '20236010', password: 'MatKhau@2026', remember: false });
check('sinh viên đăng nhập được', sv.user.role === 'student', sv.user.role);
const dash = await workspace.getDashboard();
const lopTGAR = dash.classes[0]?.id;
check('lấy được lớp của sinh viên', typeof lopTGAR === 'string' && lopTGAR.length > 0);

const hanMuc = await tutor.fetchQuota(lopTGAR);
check('hạn mức đúng 50 lượt/ngày (BR-03)', hanMuc.limit === 50, String(hanMuc.limit));
// So TƯƠNG ĐỐI: `npm run seed` chỉ đặt lại `gr2_core`, còn `daily_quotas` nằm
// trong `gr2_tgar` của ai-tutor-service nên lượt đã dùng cộng dồn trong ngày.
check('số lượt còn lại hợp lệ', hanMuc.remaining >= 0 && hanMuc.remaining <= 50,
  String(hanMuc.remaining));
const luotBanDau = hanMuc.remaining;

// `ask` trả về hàm DỪNG, không trả Promise — nên phải tự chờ tới lúc luồng
// đóng. Bọc trong Promise để bài thử đọc được kết quả cuối.
const hoi = (classId, payload) =>
  new Promise((resolve) => {
    const thu = { deltas: [], citations: null, refusal: null, error: null, session: null, mode: null, quota: null };
    let xong = false;
    const ket = () => { if (!xong) { xong = true; resolve(thu); } };
    const dung = tutor.ask(classId, payload, {
      onSession: (d) => { thu.session = d; },
      onMode: (d) => { thu.mode = d; },
      onDelta: (t) => thu.deltas.push(t),
      onCitations: (c) => { thu.citations = c; setTimeout(ket, 50); },
      onRefusal: (d) => { thu.refusal = d; },
      onError: (d) => { thu.error = d; setTimeout(ket, 50); },
      onQuota: (d) => { thu.quota = d; setTimeout(ket, 50); },
    });
    // Chốt an toàn: luồng treo thì bài thử phải kết thúc, không chờ vô hạn.
    setTimeout(() => { dung(); ket(); }, 40000);
  });

const ngoaiPhamVi = await hoi(lopTGAR, { question: 'Cách nấu phở bò Hà Nội ngon nhất là gì?' });
check('mở phiên trước khi trả lời', typeof ngoaiPhamVi.session?.sessionId === 'string',
  JSON.stringify(ngoaiPhamVi.session));
check('tạm giữ ĐÚNG 01 lượt ngay khi gửi',
  ngoaiPhamVi.session?.remaining === luotBanDau - 1,
  `${luotBanDau} -> ${ngoaiPhamVi.session?.remaining}`);
// Câu hỏi đời sống: ngoài phạm vi dù kho tri thức có gì. Chặn ở tầng 1 (kho
// rỗng / điểm quá thấp) hoặc tầng 2 (mô hình tự xác nhận không có căn cứ) —
// cả hai đều phải ra `E-TR-03` và KHÔNG được phát chữ nào.
check('câu ngoài phạm vi bị từ chối, không đoán (BR-04)',
  ngoaiPhamVi.refusal?.code === 'E-TR-03' && ngoaiPhamVi.deltas.length === 0,
  JSON.stringify({ refusal: ngoaiPhamVi.refusal, deltas: ngoaiPhamVi.deltas.length }));
check('câu từ chối đúng nguyên văn',
  (ngoaiPhamVi.refusal?.message ?? '').startsWith('Câu hỏi này nằm ngoài tài liệu của lớp'),
  ngoaiPhamVi.refusal?.message);
check('hoàn trả lại ĐÚNG 01 lượt (NL.03)', ngoaiPhamVi.quota?.remaining === luotBanDau,
  JSON.stringify(ngoaiPhamVi.quota));
const sauKhiHoan = await tutor.fetchQuota(lopTGAR);
check('số lượt còn lại khớp khi tải lại', sauKhiHoan.remaining === luotBanDau,
  String(sauKhiHoan.remaining));

console.log('== Trợ giảng ảo — các cửa chặn ==');
const sai = await hoi(lopTGAR, { question: 'abc' });
check('câu hỏi < 5 ký tự bị chặn (NL.01)', sai.error?.code === 'E-SYS-400',
  JSON.stringify(sai.error));
check('KHÔNG trừ lượt cho câu hỏi sai độ dài',
  (await tutor.fetchQuota(lopTGAR)).remaining === luotBanDau);

const lopLa = await hoi('00000000-0000-4000-8000-000000000000', { question: 'Mô hình OSI gồm mấy tầng?' });
check('lớp mình không học bị chặn (BR-01)',
  typeof lopLa.error?.code === 'string' && lopLa.error.code.startsWith('E-'),
  JSON.stringify(lopLa.error));

// Lớp KHÔNG TỒN TẠI khác lớp mình-không-học: cái trước là 404, cái sau là
// `E-LM-07`. Phân biệt được là đúng — gộp cả hai thành `E-LM-07` sẽ cho người
// ngoài biết lớp nào có thật.
await expectCode('lớp không tồn tại thì trả 404', 'E-SYS-404', () =>
  tutor.fetchQuota('00000000-0000-4000-8000-000000000000'));

await roiPhien();
await auth.login({ identifier: 'GV001', password: 'MatKhau@2026', remember: false });
await expectCode('giảng viên không đi cửa Trợ giảng', 'E-SYS-403', () =>
  tutor.fetchQuota(lopTGAR));
await roiPhien();


console.log(`\nKết quả: ${pass} đúng, ${fail} sai`);
process.exit(fail === 0 ? 0 : 1);
