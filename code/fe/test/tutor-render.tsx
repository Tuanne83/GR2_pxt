// Kết xuất thật `TutorChatPanel` ở phía máy chủ để bắt lỗi dựng và kiểm các
// chuỗi nghiệp vụ.
//
// Vì sao cần: `tsc` chỉ bảo đảm kiểu đúng, không bảo đảm khung hình vẽ ra đúng
// thứ. Phiên làm việc này không có công cụ trình duyệt nên không bấm thử được;
// kết xuất ra HTML là mức kiểm cao nhất còn lại — nó bắt được lỗi import thiếu,
// lỗi thời gian chạy khi dựng, và việc quên hiện một trạng thái.
//
// Cái nó KHÔNG kiểm: bố cục, màu, và hành vi khi người dùng bấm. Những thứ đó
// vẫn phải xem bằng mắt trên trình duyệt.

import { renderToStaticMarkup } from 'react-dom/server';
import { PdfCitationViewer, type PdfCitationViewerProps } from '../src/components/tutor/PdfCitationViewer';
import {
  TutorChatPanel,
  pickPrimaryCitationDoc,
  type ChatCitation,
  type ChatMessage,
} from '../src/components/tutor/TutorChatPanel';
import { QuizGenerationConfig } from '../src/components/quiz/QuizGenerationConfig';
import { QuizGenerationProgress } from '../src/components/quiz/QuizGenerationProgress';
import { QuizReviewEditor } from '../src/components/quiz/QuizReviewEditor';
import { StudentExamListPanel } from '../src/components/quiz/StudentExamListPanel';
import { InstructorExamListPanel } from '../src/components/quiz/InstructorExamListPanel';
import { StudentQuizTaking } from '../src/components/quiz/StudentQuizTaking';
import { StudentQuizResult } from '../src/components/quiz/StudentQuizResult';
import { OutcomesPanel } from '../src/components/course/OutcomesPanel';
import { EssayAssignmentConfig } from '../src/components/essay/EssayAssignmentConfig';
import { StudentEssayWorkspace } from '../src/components/essay/StudentEssayWorkspace';
import { EssayGradingWorkspace } from '../src/components/essay/EssayGradingWorkspace';
import { PublishScoresModal } from '../src/components/essay/PublishScoresModal';
import { EssayAssignmentListPanel } from '../src/components/essay/EssayAssignmentListPanel';
import { PathGoalScreen } from '../src/components/path/PathGoalScreen';
import { PathTimelineScreen } from '../src/components/path/PathTimelineScreen';
import {
  MOCK_ACTIVE_PATH,
  MOCK_ELIGIBILITY_BLOCKED_ATTEMPT,
  MOCK_ELIGIBILITY_BLOCKED_NO_MATERIAL,
  MOCK_ELIGIBILITY_BLOCKED_QUOTA,
  MOCK_ELIGIBILITY_READY,
} from '../src/pages/path/path.mock';
import {
  ESSAY_SUBMISSION_STATUS_LABEL,
  scoreToCents,
} from '../src/components/essay/essayHelpers';
import {
  MOCK_ESSAY_ASSIGNMENT,
  MOCK_ESSAY_OUTCOMES,
  MOCK_ESSAY_RUBRIC,
  MOCK_STUDENT_NOT_SUBMITTED_VIEW,
  MOCK_STUDENT_PUBLISHED_VIEW,
  MOCK_SUBMISSION_DETAIL,
  MOCK_SUBMISSION_LIST,
} from '../src/pages/essay/essay.mock';
import { optionIdsToSelectedLabels } from '../src/api/quiz';
import type { QuizQuestion } from '../src/types/quiz';
import type { OutcomeList, SyllabusSummary } from '../src/api/outcomes';

const RA: Array<[string, boolean, string]> = [];
const check = (nhan: string, dat: boolean, chiTiet = '') => RA.push([nhan, dat, chiTiet]);

function dung(props: Parameters<typeof TutorChatPanel>[0]): string {
  return renderToStaticMarkup(<TutorChatPanel {...props} />);
}

const CO_BAN = {
  sessionTitle: 'Trợ giảng ảo — IT3080-01 · Mạng máy tính 01',
  onSend: () => {},
};

// 1. Khung rỗng, đầu phiên.
const rong = dung({ ...CO_BAN, messages: [], quota: { remaining: 50, limit: 50 } });
check('dựng được khung rỗng', rong.length > 500, String(rong.length));
check('hiện nhãn hạn mức (BR-03)', rong.includes('Còn 50/50 lượt'));
check('hiện tên phiên', rong.includes('Mạng máy tính 01'));
check('KHÔNG hiện nút mở 2 cột PDF khi chưa có FC.TGAR.TDP', !rong.includes('Mở rộng 2 cột'));
check('nút Gửi bị khóa khi ô nhập rỗng', rong.includes('disabled=""'));

// 2. Đang truyền phản hồi.
const dangChay: ChatMessage[] = [
  { id: 'q1', role: 'student', text: 'Mô hình OSI gồm những tầng nào?' },
  { id: 'a1', role: 'ai', text: 'Mô hình OSI gồm 7 tầng', streaming: true, badge: '[Giải thích lý thuyết]' },
];
const chay = dung({
  ...CO_BAN,
  messages: dangChay,
  quota: { remaining: 49, limit: 50 },
  streaming: true,
  onStop: () => {},
});
check('hiện câu hỏi của sinh viên', chay.includes('Mô hình OSI gồm những tầng nào?'));
check('hiện phần chữ đã nhận', chay.includes('Mô hình OSI gồm 7 tầng'));
check('hiện huy hiệu chế độ (BR-05)', chay.includes('[Giải thích lý thuyết]'));
check('hiện nút Dừng phản hồi (TD.03)', chay.includes('Dừng phản hồi'));
check('hạn mức đã trừ 1', chay.includes('Còn 49/50 lượt'));
check('ô nhập bị khóa khi đang truyền (BR-08)', chay.includes('Trợ giảng đang trả lời'));

// 3. Chờ chữ đầu tiên — mốc 4 giây, phải có dấu hiệu đang xử lý.
const choChu = dung({
  ...CO_BAN,
  messages: [{ id: 'a2', role: 'ai', text: '', streaming: true }],
  streaming: true,
  onStop: () => {},
});
check('chờ chữ đầu có câu đang-xử-lý, không để màn đứng im', choChu.includes('đang đọc tài liệu của lớp'));

// 4. Trả lời xong, đính nhiều thẻ trích dẫn.
const xong: ChatMessage[] = [
  {
    id: 'a3',
    role: 'ai',
    text: 'Mô hình OSI gồm 7 tầng [co-chu.pdf, trang 1].',
    badge: '[Giải thích lý thuyết]',
    sourceDoc: 'co-chu.pdf',
    citations: [
      { materialId: 'm1', fileName: 'co-chu.pdf', pageNumber: 1, label: 'co-chu.pdf, trang 1' },
      { materialId: 'm1', fileName: 'co-chu.pdf', pageNumber: 1, label: 'co-chu.pdf, trang 1' },
      { materialId: 'm2-stale', fileName: 'co-chu.pdf', pageNumber: 1, label: 'co-chu.pdf, trang 1' },
      { materialId: 'm1', fileName: 'co-chu.pdf', pageNumber: 2, label: 'co-chu.pdf, trang 2' },
    ],
  },
];
const html = dung({ ...CO_BAN, messages: xong, quota: { remaining: 49, limit: 50 } });
check('hiện thẻ trích dẫn trang 1', html.includes('co-chu.pdf, trang 1'));
check('khử trùng lặp thẻ trích dẫn cùng nhãn (co-chu.pdf, trang 1 chỉ vẽ đúng 1 thẻ)',
  html.split('Nguồn: co-chu.pdf, trang 1').length - 1 === 1,
  String(html.split('Nguồn: co-chu.pdf, trang 1').length - 1));
check('hiện cả thẻ trang 2 (nhiều thẻ)', html.includes('co-chu.pdf, trang 2'));
check('hiện nhãn Dựa trên tài liệu', html.includes('Dựa trên co-chu.pdf'));
check('hết truyền thì KHÔNG còn nút Dừng', !html.includes('Dừng phản hồi'));

// 4b. Kết xuất Markdown và inline trích dẫn
const markdownMessage: ChatMessage[] = [
  {
    id: 'a-md',
    role: 'ai',
    text: 'Dưới đây là **khái niệm quan trọng**:\n- Giao thức `HTTP` chạy trên cổng 80.\n- Giao thức `HTTPS` bảo mật [slide-mang.pdf, trang 12].\n* Lưu ý *quan trọng* khi thực hành.',
    citations: [
      { materialId: 'm1', fileName: 'slide-mang.pdf', pageNumber: 12, label: 'slide-mang.pdf, trang 12' },
    ],
  },
];
const mdHtml = dung({ ...CO_BAN, messages: markdownMessage });
check('Markdown: bôi đậm thành thẻ <strong>', mdHtml.includes('<strong') && mdHtml.includes('khái niệm quan trọng</strong>'));
check('Markdown: mã nội dòng thành thẻ <code>', mdHtml.includes('<code') && mdHtml.includes('HTTP</code>') && mdHtml.includes('HTTPS</code>'));
check('Markdown: in nghiêng thành thẻ <em>', mdHtml.includes('<em') && mdHtml.includes('quan trọng</em>'));
check('Markdown: danh sách gạch đầu dòng thành thẻ <ul> và <li>', mdHtml.includes('<ul') && mdHtml.includes('<li'));
check('Markdown: trích dẫn nội dòng render thành nút bấm trích dẫn', mdHtml.includes('slide-mang.pdf, trang 12') && mdHtml.includes('button'));

// 4c. Thuật toán chọn tài liệu nguồn đại diện theo tần suất trích dẫn trong văn bản
const textWithFrequencies =
  'Theo tài liệu [GiaoTrinh_Mang.pdf, trang 10], mô hình OSI có 7 tầng. ' +
  'Ngoài ra [GiaoTrinh_Mang.pdf, trang 15] cũng khẳng định điều này. ' +
  'Tham khảo thêm [Slide_TongQuan.pdf, trang 3].';
const sampleCitations: ChatCitation[] = [
  { materialId: 's1', fileName: 'Slide_TongQuan.pdf', pageNumber: 3, label: 'Slide_TongQuan.pdf, trang 3' },
  { materialId: 'gt1', fileName: 'GiaoTrinh_Mang.pdf', pageNumber: 10, label: 'GiaoTrinh_Mang.pdf, trang 10' },
  { materialId: 'gt1', fileName: 'GiaoTrinh_Mang.pdf', pageNumber: 15, label: 'GiaoTrinh_Mang.pdf, trang 15' },
];
const chosen = pickPrimaryCitationDoc(textWithFrequencies, sampleCitations);
check('pickPrimaryCitationDoc: chọn GiaoTrinh_Mang.pdf vì tần suất 2 > 1 dù Slide_TongQuan đứng đầu',
  chosen.fileName === 'GiaoTrinh_Mang.pdf' && chosen.materialId === 'gt1',
  JSON.stringify(chosen));

// 5. Ngoài phạm vi — E-TR-03. Đây là câu trả lời ĐÚNG, không phải sự cố.
const tuChoi = dung({
  ...CO_BAN,
  messages: [
    {
      id: 'a4',
      role: 'ai',
      text: '',
      notice: {
        kind: 'refusal',
        code: 'E-TR-03',
        message:
          'Câu hỏi này nằm ngoài tài liệu của lớp nên mình không thể trả lời chắc chắn. ' +
          'Bạn vui lòng tham khảo thêm tài liệu môn học hoặc thảo luận cùng giảng viên nhé!',
      },
    },
  ],
  quota: { remaining: 50, limit: 50 },
});
check('hiện nguyên văn câu từ chối E-TR-03', tuChoi.includes('nằm ngoài tài liệu của lớp'));
check('từ chối KHÔNG tô màu lỗi', !tuChoi.includes('text-hust-error">Câu hỏi này nằm ngoài'));
check('từ chối thì hoàn lượt, hạn mức về 50', tuChoi.includes('Còn 50/50 lượt'));

// 6. Lỗi dịch vụ — E-TR-05, tô màu lỗi và cho thử lại.
const loi = dung({
  ...CO_BAN,
  messages: [
    {
      id: 'a5',
      role: 'ai',
      text: '',
      notice: {
        kind: 'error',
        code: 'E-TR-05',
        message: "Hệ thống phản hồi chậm do quá tải mạng. Vui lòng bấm 'Thử lại' hoặc đổi câu hỏi khác.",
      },
    },
  ],
});
check('hiện câu lỗi E-TR-05', loi.includes('Hệ thống phản hồi chậm'));
check('lỗi có vai trò alert cho trình đọc màn hình', loi.includes('role="alert"'));
check('lỗi tô màu lỗi', loi.includes('text-hust-error'));

// 7. Hết hạn mức — E-TR-02, khóa ô nhập.
const hetLuot = dung({ ...CO_BAN, messages: [], quota: { remaining: 0, limit: 50 } });
check('hiện Còn 0/50', hetLuot.includes('Còn 0/50 lượt'));
check('khóa ô nhập khi hết lượt (NL.02)', hetLuot.includes('Đã hết lượt hỏi hôm nay'));
check('hiện câu thông báo E-TR-02', hetLuot.includes('50 lượt hỏi trong ngày'));

// 8. Không có hạn mức (tab đang tắt / mất mạng) — vẫn dựng được, chỉ ẩn nhãn.
const khongHanMuc = dung({ ...CO_BAN, messages: [], quota: null });
check('thiếu hạn mức vẫn dựng được, không sập', khongHanMuc.length > 500);
check('và ẩn nhãn hạn mức', !khongHanMuc.includes('lượt'));

// 9. FC.TGAR.TDP — Đối chiếu trích dẫn tương tác trên trình xem PDF 2 cột (SCR-TR-02).
function dungPdf(props: PdfCitationViewerProps): string {
  return renderToStaticMarkup(<PdfCitationViewer {...props} />);
}

const theTrichDan: ChatCitation = {
  materialId: 'm1',
  fileName: 'Slide_Chuong4_BST.pdf',
  pageNumber: 18,
  label: 'Slide_Chuong4_BST.pdf, trang 18',
  quotedText:
    'Mọi phép xoay đơn (LL, RR) và xoay kép (LR, RL) chỉ cập nhật tối đa 3 liên kết con trỏ cục bộ nên có độ phức tạp O(1).',
};

const chatMoPdf = dung({
  ...CO_BAN,
  messages: xong,
  pdfSplit: true,
  onTogglePdfSplit: () => {},
  activeCitation: { materialId: 'm1', fileName: 'co-chu.pdf', pageNumber: 1, label: 'co-chu.pdf, trang 1' },
});
check('TDP: hiện nút Mở rộng 2 cột trích dẫn PDF khi đã gắn hàm', chatMoPdf.includes('Mở rộng 2 cột trích dẫn PDF'));
check('TDP: thẻ trích dẫn đang mở có aria-pressed="true" và viền đậm', chatMoPdf.includes('aria-pressed="true"') && chatMoPdf.includes('border-2 border-hust-action'));

// 9a. Luồng cơ bản CB.03–CB.06: mở đúng trang X, tô sáng quotedText, thanh công cụ zoom & nút Hỏi thêm về trang này.
const pdfSanSang = dungPdf({
  citation: theTrichDan,
  totalPages: 42,
  initialStatus: 'ready',
  onAskAboutPage: () => {},
  onClose: () => {},
});
check('TDP CB.03: tiêu đề hiện đúng tên tệp và số trang X/Tổng', pdfSanSang.includes('Slide_Chuong4_BST.pdf — Trang 18/42'));
check('TDP CB.04: tô sáng nguyên văn đoạn trích dẫn nguồn (quotedText)', pdfSanSang.includes('Mọi phép xoay đơn (LL, RR) và xoay kép (LR, RL)'));
check('TDP CB.05: có thanh công cụ Zoom 100% và Vừa khung (Fit Width)', pdfSanSang.includes('100%') && pdfSanSang.includes('Vừa khung (Fit Width)'));
check('TDP CB.06: có nút Hỏi thêm về trang này (đang bật)', pdfSanSang.includes('Hỏi thêm về trang này'));
check('TDP TD.02: có nút ← Quay lại cuộc trò chuyện cho màn hình di động (< 1024px)', pdfSanSang.includes('← Quay lại cuộc trò chuyện'));

// 9b. Luồng ngoại lệ NL.01 (410 E-TR-06): Tài liệu gốc đã bị giảng viên gỡ hoặc thay thế.
const pdfThayDoi = dungPdf({
  citation: theTrichDan,
  initialStatus: 'changed',
  onAskAboutPage: () => {},
  onClose: () => {},
});
check('TDP NL.01: hiện tiêu đề cảnh báo "Tài liệu gốc đã thay đổi"', pdfThayDoi.includes('Tài liệu gốc đã thay đổi'));
check('TDP NL.01: hiện nguyên văn đoạn trích dẫn lưu trữ từ sự kiện citations (BR-06)', pdfThayDoi.includes('Mọi phép xoay đơn (LL, RR)'));
check('TDP NL.01: khóa nút Hỏi thêm về trang này khi tài liệu gốc đã bị gỡ/thay', pdfThayDoi.includes('disabled=""') && pdfThayDoi.includes('Hỏi thêm về trang này'));

// 9c. Luồng ngoại lệ NL.02: Lỗi kết nối mạng khi tải tệp PDF.
const pdfMatMang = dungPdf({
  citation: theTrichDan,
  initialStatus: 'network_error',
  onClose: () => {},
});
check('TDP NL.02: hiện đúng câu thông báo mất mạng khi tải PDF', pdfMatMang.includes('Không thể tải trang tài liệu PDF do kết nối mạng gián đoạn.'));
check('TDP NL.02: hiện nút Tải lại trang PDF kèm đoạn trích lưu trữ', pdfMatMang.includes('Tải lại trang PDF') && pdfMatMang.includes('Mọi phép xoay đơn (LL, RR)'));

// 9d. Phục hồi phiên: Citation phục hồi không có materialId (materialId: '') tự động kích hoạt khung NL.01
const citationPhucHoi: ChatCitation = {
  materialId: '',
  fileName: 'Chuong1.pdf',
  pageNumber: 50,
  label: 'Chuong1.pdf, trang 50',
  quotedText: 'Trích đoạn phục hồi từ CSDL không có khóa liên kết gốc.',
};
const pdfPhucHoi = dungPdf({
  citation: citationPhucHoi,
  onClose: () => {},
});
check('Khôi phục phiên: citation không có materialId tự động vào khung dự phòng NL.01', pdfPhucHoi.includes('Tài liệu gốc đã thay đổi') && pdfPhucHoi.includes('Trích đoạn phục hồi từ CSDL'));

// 10. MD.QLTN — Kiểm tra hợp đồng giao diện nối API thật (TBG, TTD, DUY, LAM, KQ).
const qgCauHinhLoi = renderToStaticMarkup(
  <QuizGenerationConfig
    initialConfig={{
      sourceDocId: 'mat-1',
      sourceDocName: 'Slide_Chuong4_AVL.pdf',
      totalDocPages: 30,
      hasTextLayer: true,
      fromPage: 1,
      toPage: 45, // vượt quá 30 trang -> E-QG-03
      totalQuestions: 20,
      bloomDistribution: {
        recognizePercent: 30,
        understandPercent: 30,
        applyPercent: 30, // tổng = 90% -> E-QG-04
        recognizeCount: 6,
        understandCount: 6,
        applyCount: 8,
      },
      autoDetailedExplanation: true,
      aiFocusNote: '',
    }}
    onStart={() => {}}
    onCancel={() => {}}
  />,
);
check('QLTN TBG: hiện thanh điều hướng toàn cục kèm nút "← Quay lại môn học" theo Figma 43:416', qgCauHinhLoi.includes('← Quay lại môn học') && qgCauHinhLoi.includes('Ngân hàng đề trắc nghiệm'));
check('QLTN TBG: báo lỗi E-QG-03 khi trang kết thúc vượt tổng số trang tài liệu', qgCauHinhLoi.includes('Khoảng trang không hợp lệ') && qgCauHinhLoi.includes('1 đến 30'));
check('QLTN TBG: báo lỗi E-QG-04 khi tổng tỷ lệ Bloom khác 100%', qgCauHinhLoi.includes('Tổng tỷ lệ phân bổ theo thang Bloom phải bằng chính xác 100% (Hiện tại: 90%)'));

const qgTienDoChoDuyet = renderToStaticMarkup(
  <QuizGenerationProgress
    task={{
      id: 'set-1',
      materialId: 'mat-1',
      materialName: 'Slide_Chuong4_AVL.pdf',
      pageFrom: 1,
      pageTo: 20,
      requestedCount: 20,
      generatedCount: 18,
      ratioRecognize: 30,
      ratioUnderstand: 40,
      ratioApply: 30,
      status: 'pending_review',
    }}
    onOpenReview={() => {}}
  />,
);
check('QLTN TTD: trạng thái pending_review hiện nút Mở duyệt với generatedCount thật', qgTienDoChoDuyet.includes('Chờ duyệt câu hỏi') && qgTienDoChoDuyet.includes('Mở duyệt 18 câu hỏi'));

const qgTienDoDangChay = renderToStaticMarkup(
  <QuizGenerationProgress
    task={{
      id: 'set-proc',
      materialId: 'mat-1',
      materialName: 'Slide_Chuong4_AVL.pdf',
      pageFrom: 1,
      pageTo: 20,
      requestedCount: 20,
      generatedCount: 0,
      ratioRecognize: 30,
      ratioUnderstand: 40,
      ratioApply: 30,
      status: 'processing',
    }}
    onOpenReview={() => {}}
  />,
);
check('QLTN TTD: trạng thái processing không lộ % giả, có spinner xoay và thanh animate-pulse',
  !qgTienDoDangChay.includes('65%') &&
  qgTienDoDangChay.includes('animate-spin') &&
  qgTienDoDangChay.includes('animate-pulse') &&
  qgTienDoDangChay.includes('Đang bóc tách trang 1–20'));

const qgTienDoThat = renderToStaticMarkup(
  <QuizGenerationProgress
    task={{
      id: 'set-proc-2',
      materialId: 'mat-1',
      materialName: 'Slide_Chuong4_AVL.pdf',
      pageFrom: 1,
      pageTo: 20,
      requestedCount: 20,
      generatedCount: 8,
      ratioRecognize: 30,
      ratioUnderstand: 40,
      ratioApply: 30,
      status: 'processing',
    }}
    onOpenReview={() => {}}
  />,
);
check('QLTN TTD: trạng thái processing có generatedCount>0 hiện % thật từ generatedCount/requestedCount (8/20=40%), không còn thanh animate-pulse',
  qgTienDoThat.includes('40%') &&
  !qgTienDoThat.includes('animate-pulse') &&
  qgTienDoThat.includes('animate-spin') &&
  qgTienDoThat.includes('Đã sinh 8/20 câu'));

const mauCauHoi: QuizQuestion = {
  id: 'q-1',
  orderNo: 1,
  bloomLevel: 'apply',
  stem: 'Phép xoay **LR** trên cây `AVL` có độ phức tạp là bao nhiêu?',
  sourcePage: 18,
  sourceSection: 'Mục 4.3',
  outcomeId: 'out-1',
  outcomeSource: 'ai_inferred',
  warnTopicMismatch: true,
  warnBloomMismatch: true,
  isMultiAnswer: false,
  options: [
    { id: 'o-a', label: 'A', content: '`O(1)`', isCorrect: true },
    { id: 'o-b', label: 'B', content: '`O(log N)`', isCorrect: false },
    { id: 'o-c', label: 'C', content: '`O(N)`', isCorrect: false },
    { id: 'o-d', label: 'D', content: '`O(N log N)`', isCorrect: false },
  ],
  explanation: 'Phép xoay chỉ đổi liên kết con trỏ cục bộ.',
};

const qgDuyetHtml = renderToStaticMarkup(
  <QuizReviewEditor
    quizTitle="Đề Chương 4"
    materialName="Slide_Chuong4_AVL.pdf"
    initialQuestions={[mauCauHoi]}
    outcomes={[
      {
        id: 'out-1',
        code: 'CLO2',
        statementVi: 'Phân tích cấu trúc cây cân bằng',
        statementEn: null,
        linkedPlo: 'PLO1',
        contributionLevel: 'M',
        bloomLevel: 'apply',
        orderNo: 1,
        isManual: true,
        status: 'active',
        referenceCount: 0,
        createdByCode: 'GV001',
      },
    ]}
    onBackToConfig={() => {}}
  />,
);
check('QLTN DUY: đã bỏ hẳn banner khóa chỉnh sửa độc quyền 15 phút', !qgDuyetHtml.includes('quyền biên soạn độc quyền') && !qgDuyetHtml.includes('Gia hạn thêm 15 phút'));
check('QLTN DUY: tra cứu đúng mã chuẩn đầu ra CLO2 từ outcomeId và hiện căn cứ gán chuẩn (DUY.23)', qgDuyetHtml.includes('Chuẩn: CLO2') && qgDuyetHtml.includes('AI suy luận'));
check('QLTN DUY: hiện cảnh báo lệch chuẩn chương và lệch mức Bloom (DUY.24)', qgDuyetHtml.includes('Lệch chuẩn chương') && qgDuyetHtml.includes('Lệch mức Bloom với chuẩn'));
check('QLTN DUY: dùng materialName cấp tác vụ và sourcePage', qgDuyetHtml.includes('Slide_Chuong4_AVL.pdf (Trang 18, Mục 4.3)'));
check(
  'QLTN DUY: câu một đáp án giữ type="radio", name chung và nhãn Chọn 1 đáp án đúng',
  qgDuyetHtml.includes('type="radio"') &&
    qgDuyetHtml.includes('name="correct-opt-q-1"') &&
    qgDuyetHtml.includes('Chọn 1 đáp án đúng'),
);

const mauCauHoiMulti: QuizQuestion = {
  ...mauCauHoi,
  id: 'q-multi',
  isMultiAnswer: true,
  options: [
    { id: 'om-a', label: 'A', content: 'Xoay đơn trái (LL)', isCorrect: true },
    { id: 'om-b', label: 'B', content: ' Đổi màu nút đỏ-đen', isCorrect: false },
    { id: 'om-c', label: 'C', content: 'Xoay kép trái-phải (LR)', isCorrect: true },
    { id: 'om-d', label: 'D', content: 'Tách nút B-Tree bậc M', isCorrect: false },
  ],
};

const qgDuyetMultiActiveHtml = renderToStaticMarkup(
  <QuizReviewEditor
    quizTitle="Đề Chương 4"
    materialName="Slide_Chuong4_AVL.pdf"
    initialQuestions={[mauCauHoiMulti, mauCauHoi]}
    onBackToConfig={() => {}}
  />,
);
const soOCheckedMulti = (qgDuyetMultiActiveHtml.match(/checked=""/g) ?? []).length;
check(
  'QLTN DUY: câu nhiều đáp án dựng type="checkbox", bỏ name chung, tích đủ 2 ô đúng và hiện nhãn Chọn nhiều đáp án đúng',
  qgDuyetMultiActiveHtml.includes('type="checkbox"') &&
    !qgDuyetMultiActiveHtml.includes('name="correct-opt-q-multi"') &&
    soOCheckedMulti === 2 &&
    qgDuyetMultiActiveHtml.includes('Chọn nhiều đáp án đúng'),
);

const qgDuyetMultiCollapsedHtml = renderToStaticMarkup(
  <QuizReviewEditor
    quizTitle="Đề Chương 4"
    materialName="Slide_Chuong4_AVL.pdf"
    initialQuestions={[mauCauHoi, mauCauHoiMulti]}
    onBackToConfig={() => {}}
  />,
);
check(
  'QLTN DUY: thẻ thu gọn của câu nhiều đáp án hiện đủ Đáp án: A, C và nhãn Chọn nhiều đáp án đúng',
  qgDuyetMultiCollapsedHtml.includes('Đáp án: A, C') &&
    qgDuyetMultiCollapsedHtml.includes('Chọn nhiều đáp án đúng'),
);

check('QLTN LAM: adapter optionIdsToSelectedLabels chuyển đúng sang chuỗi nhãn "AC"', optionIdsToSelectedLabels(mauCauHoi, ['o-c', 'o-a']) === 'AC');

const qgLamBaiHtml = renderToStaticMarkup(
  <StudentQuizTaking
    exam={{
      id: 'exam-1',
      title: 'Kiểm tra Chương 4',
      questions: [mauCauHoi],
    }}
    initialAnswers={[{ examQuestionId: 'q-1', selectedLabels: 'A' }]}
    onSubmit={() => {}}
  />,
);
check('QLTN LAM: khôi phục đúng lựa chọn đã lưu từ selectedLabels ("1 / 1 câu")', qgLamBaiHtml.includes('1 / 1 câu') && qgLamBaiHtml.includes('Đã trả lời (1)'));

const qgLamBaiRongHtml = renderToStaticMarkup(
  <StudentQuizTaking
    exam={{
      id: 'exam-empty',
      title: 'Kiểm tra rỗng',
      questions: [],
    }}
    onSubmit={() => {}}
  />,
);
check('QLTN LAM: đề không có câu hỏi (hoặc đã nộp) không bị crash, hiện thông báo an toàn', qgLamBaiRongHtml.includes('chưa có câu hỏi nào hoặc đã được hoàn thành'));

const qgKetQuaLockedHtml = renderToStaticMarkup(
  <StudentQuizResult
    result={{
      submitted: true,
      locked: true,
      score: null,
    }}
  />,
);
check('QLTN KQ: nhánh đề thi chính thức locked=true chỉ hiện thông báo đã nộp, ẩn điểm số', qgKetQuaLockedHtml.includes('Đã nộp bài thành công') && !qgKetQuaLockedHtml.includes('Điểm số tổng kết'));

const qgKetQuaMoHtml = renderToStaticMarkup(
  <StudentQuizResult
    result={{
      score: 10,
      totalScore: 10,
      correctCount: 1,
      totalCount: 1,
      bloomBreakdown: {
        recognize: { correct: 0, total: 0 },
        understand: { correct: 0, total: 0 },
        apply: { correct: 1, total: 1 },
      },
      questions: [mauCauHoi],
      answers: [{ examQuestionId: 'q-1', selectedLabels: 'A', isCorrect: true }],
    }}
  />,
);
check('QLTN KQ: nhánh mở kết quả hiển thị đúng điểm, phân bổ Bloom (recognize/understand/apply) và đáp án đã chọn', qgKetQuaMoHtml.includes('10.0') && qgKetQuaMoHtml.includes('✓ Bạn chọn đúng'));

// 11. Danh sách đề đã xuất bản cho sinh viên trong lớp (StudentExamListPanel).
const dsDeRongHtml = renderToStaticMarkup(
  <StudentExamListPanel
    exams={[]}
    onStartOrContinueExam={() => {}}
    onViewResult={() => {}}
  />,
);
check('QLTN Danh sách đề SV: danh sách rỗng hiện trạng thái chưa có đề xuất bản (không dùng mock)', dsDeRongHtml.includes('Chưa có đề kiểm tra đã xuất bản'));

const dsDe6TrangThaiHtml = renderToStaticMarkup(
  <StudentExamListPanel
    exams={[
      {
        id: 'ex-open-new',
        title: 'Đề 1: Mở mới',
        purpose: 'formative_weekly',
        durationMinutes: 20,
        dueAt: null,
        closeAt: '2026-12-10T10:00:00Z',
        publishedAt: '2026-11-29T08:00:00Z',
        closedEarlyAt: null,
        questionCount: 15,
        attemptId: null,
        attemptStatus: null,
        availability: 'open',
        resultAvailable: false,
      },
      {
        id: 'ex-open-inprog',
        title: 'Đề 2: Đang làm dở',
        purpose: 'official_exam',
        durationMinutes: 45,
        dueAt: null,
        closeAt: '2026-12-10T10:00:00Z',
        publishedAt: '2026-11-29T08:00:00Z',
        closedEarlyAt: null,
        questionCount: 30,
        attemptId: 'att-2',
        attemptStatus: 'in_progress',
        availability: 'open',
        resultAvailable: false,
      },
      {
        id: 'ex-result-ready',
        title: 'Đề 3: Đã có kết quả',
        purpose: 'formative_weekly',
        durationMinutes: 20,
        dueAt: null,
        closeAt: '2026-12-10T10:00:00Z',
        publishedAt: '2026-11-29T08:00:00Z',
        closedEarlyAt: null,
        questionCount: 10,
        attemptId: 'att-3',
        attemptStatus: 'graded',
        availability: 'open',
        resultAvailable: true,
      },
      {
        id: 'ex-graded-locked',
        title: 'Đề 4: Đã nộp chờ mở',
        purpose: 'official_exam',
        durationMinutes: 60,
        dueAt: null,
        closeAt: '2026-12-10T10:00:00Z',
        publishedAt: '2026-11-29T08:00:00Z',
        closedEarlyAt: null,
        questionCount: 40,
        attemptId: 'att-4',
        attemptStatus: 'graded',
        availability: 'open',
        resultAvailable: false,
      },
      {
        id: 'ex-closed-no-att',
        title: 'Đề 5: Đã đóng chưa làm',
        purpose: 'official_exam',
        durationMinutes: 30,
        dueAt: null,
        closeAt: '2026-11-20T10:00:00Z',
        publishedAt: '2026-11-15T08:00:00Z',
        closedEarlyAt: null,
        questionCount: 20,
        attemptId: null,
        attemptStatus: null,
        availability: 'closed',
        resultAvailable: false,
      },
      {
        id: 'ex-upcoming',
        title: 'Đề 6: Chưa tới giờ mở',
        purpose: 'official_exam',
        durationMinutes: 30,
        dueAt: null,
        closeAt: '2026-12-20T10:00:00Z',
        publishedAt: '2026-12-15T08:00:00Z',
        closedEarlyAt: null,
        questionCount: 25,
        attemptId: null,
        attemptStatus: null,
        availability: 'upcoming',
        resultAvailable: false,
      },
    ]}
    onStartOrContinueExam={() => {}}
    onViewResult={() => {}}
  />,
);
check('QLTN Danh sách đề SV: hiện đủ 6 hành động chuẩn (Bắt đầu làm bài, Tiếp tục làm bài, Xem kết quả, Đã nộp chờ mở kết quả, Đã đóng, Chưa mở)',
  dsDe6TrangThaiHtml.includes('Bắt đầu làm bài') &&
  dsDe6TrangThaiHtml.includes('Tiếp tục làm bài') &&
  dsDe6TrangThaiHtml.includes('Xem kết quả') &&
  dsDe6TrangThaiHtml.includes('Đã nộp, chờ mở kết quả') &&
  dsDe6TrangThaiHtml.includes('Đã đóng') &&
  dsDe6TrangThaiHtml.includes('Chưa mở'));

// 12. Chuẩn đầu ra môn học & AI bóc tách đề cương (FC.LMSC.CDR).
const mauOutcomeList: OutcomeList = {
  courseId: 'c-1',
  courseCode: 'IT3080',
  courseName: 'Mạng máy tính',
  canEdit: true,
  atCapacity: false,
  outcomes: [
    {
      id: 'o-1',
      code: 'CLO1',
      statementVi: 'Hiểu các tầng giao thức mạng',
      statementEn: 'Understand network protocol layers',
      linkedPlo: 'PLO1',
      contributionLevel: 'M',
      bloomLevel: 'understand',
      orderNo: 1,
      isManual: false,
      status: 'active',
      referenceCount: 0,
      createdByCode: 'GV01',
    },
  ],
  referenceNote: 'Dữ liệu tham chiếu chỉ tính trong Core LMS.',
};

const mauSyllabusReview: SyllabusSummary = {
  id: 'syl-1',
  fileName: 'DeCuong_MangMayTinh.pdf',
  versionNo: 1,
  status: 'pending_review',
  uploadedAt: '2026-11-30T08:00:00Z',
  extractedCount: 3,
  failureReason: null,
  review: {
    outcomes: [
      {
        id: 'so-1',
        code: 'CLO1',
        statementVi: 'Hiểu mô hình OSI và TCP/IP',
        statementEn: 'Understand OSI and TCP/IP',
        linkedPlo: 'PLO1',
        contributionLevel: 'M',
        bloomLevel: 'understand',
        isManual: false,
      },
    ],
    topicMappings: [
      {
        outcomeId: 'so-1',
        outcomeCode: 'CLO1',
        topicId: 'top-1',
        topicCode: 'CH1',
        topicName: 'Tổng quan mạng máy tính',
      },
    ],
    unmatchedTopicCount: 2,
    assessmentComponents: [
      {
        id: 'comp-1',
        name: 'Kiểm tra giữa kỳ',
        weightPercent: 30,
        timing: 'Tuần 8',
      },
    ],
    outcomeAssessments: [
      {
        outcomeId: 'so-1',
        outcomeCode: 'CLO1',
        componentId: 'comp-1',
        componentName: 'Kiểm tra giữa kỳ',
        form: 'quiz',
      },
    ],
  },
};

const cdrRongHtml = renderToStaticMarkup(
  <OutcomesPanel
    list={mauOutcomeList}
    onCreate={async () => {}}
    onUpdate={async () => {}}
    onHide={async () => {}}
    onShow={async () => {}}
    onDelete={async () => {}}
    syllabus={null}
    onUploadSyllabus={async () => {}}
  />,
);
check(
  'CDR: khi syllabus=null ẩn khung thông tin, hiện nút Tải đề cương',
  cdrRongHtml.includes('Tải đề cương') &&
    !cdrRongHtml.includes('Tải lên lúc:') &&
    cdrRongHtml.includes('Danh sách chuẩn đầu ra đã hiệu lực'),
);

const cdrProcessingHtml = renderToStaticMarkup(
  <OutcomesPanel
    list={mauOutcomeList}
    onCreate={async () => {}}
    onUpdate={async () => {}}
    onHide={async () => {}}
    onShow={async () => {}}
    onDelete={async () => {}}
    syllabus={{
      id: 'syl-proc',
      fileName: 'DeCuong_Mang.pdf',
      versionNo: 1,
      status: 'processing',
      uploadedAt: '2026-11-30T09:00:00Z',
      extractedCount: null,
      failureReason: null,
      review: null,
    }}
    onUploadSyllabus={async () => {}}
  />,
);
check(
  'CDR: khi syllabus.status=processing hiện badge AI đang bóc tách',
  cdrProcessingHtml.includes('AI đang bóc tách…') && cdrProcessingHtml.includes('DeCuong_Mang.pdf'),
);

const cdrFailedHtml = renderToStaticMarkup(
  <OutcomesPanel
    list={mauOutcomeList}
    onCreate={async () => {}}
    onUpdate={async () => {}}
    onHide={async () => {}}
    onShow={async () => {}}
    onDelete={async () => {}}
    syllabus={{
      id: 'syl-fail',
      fileName: 'DeCuong_Loi.docx',
      versionNo: 1,
      status: 'failed',
      uploadedAt: '2026-11-30T09:00:00Z',
      extractedCount: null,
      failureReason: 'Tệp đề cương bị hỏng cấu trúc không thể đọc được văn bản.',
      review: null,
    }}
    onRetrySyllabus={async () => {}}
  />,
);
check(
  'CDR: khi syllabus.status=failed hiện failureReason và nút Thử lại',
  cdrFailedHtml.includes('Tệp đề cương bị hỏng cấu trúc') && cdrFailedHtml.includes('Thử lại'),
);

const cdrPendingReviewHtml = renderToStaticMarkup(
  <OutcomesPanel
    list={mauOutcomeList}
    onCreate={async () => {}}
    onUpdate={async () => {}}
    onHide={async () => {}}
    onShow={async () => {}}
    onDelete={async () => {}}
    syllabus={mauSyllabusReview}
    onApproveSyllabus={async () => {}}
  />,
);
check(
  'CDR: khi syllabus.status=pending_review hiện 3 thẻ đề xuất, chú thích Bloom và nút Duyệt danh sách',
  cdrPendingReviewHtml.includes('Kết quả đề xuất từ AI bóc tách đề cương') &&
    cdrPendingReviewHtml.includes('Duyệt danh sách') &&
    cdrPendingReviewHtml.includes('Mức Bloom do hệ thống AI suy luận') &&
    cdrPendingReviewHtml.includes('Hiểu mô hình OSI và TCP/IP'),
);

// 12. Bảng danh sách đề trắc nghiệm phía Giảng viên (InstructorExamListPanel)
const instructorExamEmptyHtml = renderToStaticMarkup(
  <InstructorExamListPanel
    overview={{ exams: [], totalStudents: 45 }}
    onOpenQuizManager={() => {}}
  />,
);
check(
  'GV Đề thi: khi rỗng hiện thông báo chưa xuất bản và nút Mở quản lý',
  instructorExamEmptyHtml.includes('Lớp chưa xuất bản đề trắc nghiệm nào.') &&
    instructorExamEmptyHtml.includes('Mở quản lý trắc nghiệm'),
);

const instructorExamListHtml = renderToStaticMarkup(
  <InstructorExamListPanel
    overview={{
      exams: [
        {
          id: 'exam-1',
          title: 'Đề trắc nghiệm: Chương 3.pdf (Trang 1–39)',
          purpose: 'formative_weekly',
          durationMinutes: 20,
          dueAt: null,
          closeAt: '2026-12-07T23:59:59Z',
          publishedAt: '2026-11-30T10:00:00Z',
          closedEarlyAt: null,
          questionCount: 22,
          completedCount: 1,
          availability: 'open',
        },
        {
          id: 'exam-2',
          title: 'Đề thi trắc nghiệm giữa kỳ',
          purpose: 'official_exam',
          durationMinutes: 45,
          dueAt: '2026-12-05T15:00:00Z',
          closeAt: '2026-12-05T16:00:00Z',
          publishedAt: '2026-11-30T10:00:00Z',
          closedEarlyAt: null,
          questionCount: 40,
          completedCount: 5,
          availability: 'upcoming',
        },
      ],
      totalStudents: 5,
    }}
    onOpenQuizManager={() => {}}
  />,
);
check(
  'GV Đề thi: hiện đủ 7 cột thông tin đề thi và tỷ lệ làm bài X/Y',
  instructorExamListHtml.includes('Đề trắc nghiệm: Chương 3.pdf') &&
    instructorExamListHtml.includes('Đánh giá quá trình') &&
    instructorExamListHtml.includes('Đề thi chính thức') &&
    instructorExamListHtml.includes('Đang mở') &&
    instructorExamListHtml.includes('Chưa mở') &&
    instructorExamListHtml.includes('1/5') &&
    instructorExamListHtml.includes('5/5') &&
    instructorExamListHtml.includes('22 câu') &&
    instructorExamListHtml.includes('40 câu') &&
    instructorExamListHtml.includes('sinh viên'),
);

// 13. Chấm bài tự luận theo barem (Sprint 6 - MD.CBTL)
check(
  'CBTL Helper: cộng điểm số nguyên phần trăm (2.5 * 4 === 10.0) và đủ 10 nhãn trạng thái chuẩn',
  (scoreToCents('2.5') ?? 0) * 4 === 1000 &&
    Object.keys(ESSAY_SUBMISSION_STATUS_LABEL).length === 10 &&
    ESSAY_SUBMISSION_STATUS_LABEL.pending_review === 'Chờ giảng viên duyệt' &&
    ESSAY_SUBMISSION_STATUS_LABEL.republished === 'Đã công bố lại',
);

// 13.1. SCR-EG-01 — Thiết lập đề bài & barem (FC.CBTL.TDB)
const cbtlTdbWithOutcomesHtml = renderToStaticMarkup(
  <EssayAssignmentConfig
    courseCode="IT3011"
    courseName="Cấu trúc dữ liệu & Giải thuật"
    initialAssignment={{ ...MOCK_ESSAY_ASSIGNMENT, status: 'draft' }}
    initialRubric={{
      ...MOCK_ESSAY_RUBRIC,
      criteria: [
        MOCK_ESSAY_RUBRIC.criteria[0],
        {
          ...MOCK_ESSAY_RUBRIC.criteria[1],
          outcomeId: 'out-clo3',
          outcomeCode: 'CLO3',
          warnFormMismatch: true,
        },
        {
          ...MOCK_ESSAY_RUBRIC.criteria[2],
          maxScore: '1.5',
          outcomeId: null,
          outcomeCode: null,
        },
      ],
      totalScore: '8.5',
    }}
    outcomes={MOCK_ESSAY_OUTCOMES}
    onSuggestRubric={async () => ({ criteria: [] })}
    onSaveDraft={async () => {}}
    onPublish={async () => {}}
    onCancel={() => {}}
  />,
);
check(
  'CBTL TDB (SCR-EG-01): báo lệch điểm khi tổng 8.5/10.0, hiện bảng độ phủ CĐR, bôi vàng chưa gắn chuẩn và cảnh báo warnFormMismatch (AC.16, AC.17)',
  cbtlTdbWithOutcomesHtml.includes('Tổng điểm: 8.5/10.0 đ') &&
    cbtlTdbWithOutcomesHtml.includes('còn thiếu 1.5 đ') &&
    cbtlTdbWithOutcomesHtml.includes('AI gợi ý tiêu chí barem') &&
    cbtlTdbWithOutcomesHtml.includes('Đề cương không đánh giá CLO3 bằng bài luận') &&
    cbtlTdbWithOutcomesHtml.includes('CLO2') &&
    cbtlTdbWithOutcomesHtml.includes('(Chưa có tiêu chí nào)') &&
    cbtlTdbWithOutcomesHtml.includes('Tiêu chí chưa gắn chuẩn đầu ra'),
);

const cbtlTdbNoOutcomesHtml = renderToStaticMarkup(
  <EssayAssignmentConfig
    initialAssignment={{ ...MOCK_ESSAY_ASSIGNMENT, status: 'draft' }}
    initialRubric={MOCK_ESSAY_RUBRIC}
    outcomes={[]}
    onCancel={() => {}}
  />,
);
check(
  'CBTL TDB (SCR-EG-01): môn chưa khai CĐR thì tự ẩn cột CĐR và bảng độ phủ (BR-13)',
  cbtlTdbNoOutcomesHtml.includes('Tổng điểm: 10.0/10.0 đ') &&
    !cbtlTdbNoOutcomesHtml.includes('Độ phủ Chuẩn đầu ra môn học'),
);

// 13.2. SCR-EG-02 — Sinh viên làm bài, nộp bài & xem điểm (5 nhánh loại trừ nhau)
const cbtlSvDraftHtml = renderToStaticMarkup(
  <StudentEssayWorkspace
    courseCode="IT3011"
    view={MOCK_STUDENT_NOT_SUBMITTED_VIEW}
    nowIso="2026-12-03T15:00:00.000Z"
    onBackToCourse={() => {}}
  />,
);
check(
  'CBTL LNB (SCR-EG-02 nhánh chưa nộp): hiện banner khôi phục nháp tự lưu, khung soạn thảo và ẩn đáp án mẫu modelAnswer',
  cbtlSvDraftHtml.includes('Phát hiện bản nháp tự lưu lúc') &&
    cbtlSvDraftHtml.includes('Khôi phục') &&
    cbtlSvDraftHtml.includes('Nộp bài làm') &&
    !cbtlSvDraftHtml.includes('1.44 log2(N+2)') &&
    !cbtlSvDraftHtml.includes('Điểm chính thức'),
);

const cbtlSvSubmittedLateHtml = renderToStaticMarkup(
  <StudentEssayWorkspace
    view={{
      ...MOCK_STUDENT_NOT_SUBMITTED_VIEW,
      submission: {
        ...MOCK_STUDENT_NOT_SUBMITTED_VIEW.submission!,
        status: 'submitted',
        isLate: true,
        submittedAt: '2026-12-16T01:00:00.000Z',
        contentText: 'Bài nộp bước 1 của sinh viên.',
      },
    }}
    nowIso="2026-12-16T02:00:00.000Z"
    onBackToCourse={() => {}}
  />,
);
check(
  'CBTL LNB (SCR-EG-02 nhánh đã nộp): hiện nhãn Đã nộp + Nộp trễ, nút Xác nhận nộp để chấm và Nộp lại bài',
  cbtlSvSubmittedLateHtml.includes('Đã nộp') &&
    cbtlSvSubmittedLateHtml.includes('Nộp trễ') &&
    cbtlSvSubmittedLateHtml.includes('Xác nhận nộp để chấm') &&
    cbtlSvSubmittedLateHtml.includes('Nộp lại bài'),
);

const cbtlSvLockedGradingHtml = renderToStaticMarkup(
  <StudentEssayWorkspace
    view={{
      ...MOCK_STUDENT_NOT_SUBMITTED_VIEW,
      submission: {
        ...MOCK_STUDENT_NOT_SUBMITTED_VIEW.submission!,
        status: 'pending_review',
        submittedAt: '2026-12-02T20:00:00.000Z',
        lockedAt: '2026-12-02T20:05:00.000Z',
        contentText: 'Bài làm đã khóa đang chờ giảng viên duyệt.',
      },
    }}
    nowIso="2026-12-03T15:00:00.000Z"
    onBackToCourse={() => {}}
  />,
);
check(
  'CBTL LNB (SCR-EG-02 nhánh đang chấm/chờ duyệt): hiện E-EG-02, nhãn Chờ giảng viên duyệt và ẩn nút nộp/điểm tạm (BR-05)',
  cbtlSvLockedGradingHtml.includes('Chờ giảng viên duyệt') &&
    cbtlSvLockedGradingHtml.includes('Bài của bạn đang được chấm hoặc đã được chấm nên không thể nộp lại.') &&
    !cbtlSvLockedGradingHtml.includes('Nộp bài làm') &&
    !cbtlSvLockedGradingHtml.includes('Điểm chính thức'),
);

const cbtlSvClosedHtml = renderToStaticMarkup(
  <StudentEssayWorkspace
    view={MOCK_STUDENT_NOT_SUBMITTED_VIEW}
    nowIso="2026-12-20T00:00:00.000Z"
    onBackToCourse={() => {}}
  />,
);
check(
  'CBTL LNB (SCR-EG-02 nhánh quá hạn đóng): thay khối nút nộp bằng Không nộp bài và thông báo E-EG-03',
  cbtlSvClosedHtml.includes('Không nộp bài') &&
    cbtlSvClosedHtml.includes('Bài tập đã đóng nhận bài lúc') &&
    cbtlSvClosedHtml.includes('Bạn không thể nộp thêm.') &&
    !cbtlSvClosedHtml.includes('Nộp bài làm'),
);

const cbtlSvPublishedRedHtml = renderToStaticMarkup(
  <StudentEssayWorkspace
    view={MOCK_STUDENT_PUBLISHED_VIEW}
    nowIso="2026-12-04T10:00:00.000Z"
    onBackToCourse={() => {}}
  />,
);
check(
  'CBTL LNB (SCR-EG-02 nhánh đã công bố lại): hiện điểm 8.5 bôi đỏ (changedAfterPublish), bảng tiêu chí + nhận xét GV, không có nút phúc khảo',
  cbtlSvPublishedRedHtml.includes('Đã công bố lại') &&
    cbtlSvPublishedRedHtml.includes('Điểm đã được điều chỉnh sau công bố') &&
    cbtlSvPublishedRedHtml.includes('text-red-700') &&
    cbtlSvPublishedRedHtml.includes('8.5') &&
    cbtlSvPublishedRedHtml.includes('Đã điều chỉnh +0.5đ') &&
    !cbtlSvPublishedRedHtml.includes('Gửi yêu cầu phúc khảo'),
);

// 13.3. SCR-EG-04 — Không gian chấm 2 cột & SCR-EG-03-M1 — Hộp thoại công bố điểm
const cbtlKgcHtml = renderToStaticMarkup(
  <EssayGradingWorkspace
    courseCode="IT3011"
    assignment={MOCK_ESSAY_ASSIGNMENT}
    submissions={MOCK_SUBMISSION_LIST.submissions}
    totalStudents={MOCK_SUBMISSION_LIST.totalStudents}
    activeSubmissionId="sub-1"
    detail={{
      ...MOCK_SUBMISSION_DETAIL,
      scores: [
        MOCK_SUBMISSION_DETAIL.scores[0],
        MOCK_SUBMISSION_DETAIL.scores[1],
        {
          ...MOCK_SUBMISSION_DETAIL.scores[2],
          aiScore: '0.0',
          evidenceText: null,
        },
      ],
    }}
    isOffline={true}
    onBackToCourse={() => {}}
    onSelectSubmission={() => {}}
    onRegradeAi={async () => {}}
    onOpenPublishModal={() => {}}
  />,
);
check(
  'CBTL KGC (SCR-EG-04): hiện danh sách bài nộp kèm E-EG-06 (Chấm lại/Chấm thủ công), cảnh báo rớt mạng KGC.12, trích dẫn văn bản và nhãn Không tìm thấy bằng chứng',
  cbtlKgcHtml.includes('Duyệt tất cả và Công bố điểm (2)') &&
    cbtlKgcHtml.includes('Chưa chấm được bài sau 3 lần thử. Vui lòng chọn Chấm lại hoặc chấm thủ công.') &&
    cbtlKgcHtml.includes('Chấm lại bằng AI') &&
    cbtlKgcHtml.includes('Chấm thủ công') &&
    cbtlKgcHtml.includes('Mất kết nối mạng — Đang chờ kết nối lại. Dữ liệu đang nhập trên màn hình vẫn được bảo toàn.') &&
    cbtlKgcHtml.includes('Không tìm thấy bằng chứng trong bài làm'),
);

const cbtlKgcPostPublishHtml = renderToStaticMarkup(
  <EssayGradingWorkspace
    assignment={MOCK_ESSAY_ASSIGNMENT}
    submissions={MOCK_SUBMISSION_LIST.submissions}
    totalStudents={48}
    activeSubmissionId="sub-1"
    detail={{
      ...MOCK_SUBMISSION_DETAIL,
      submission: {
        ...MOCK_SUBMISSION_DETAIL.submission,
        status: 'republished',
        finalTotalScore: '8.5',
        changedAfterPublish: true,
        publishedAt: '2026-12-03T10:00:00.000Z',
      },
      scoreChangeLog: [
        {
          criterionId: 'crit-2',
          criterionCode: 'C1.2',
          oldScore: '2.0',
          newScore: '2.5',
          reason: 'Bổ sung điểm phân tích phép xoay kép LR.',
          source: 'manual_adjust',
          changedBy: 'gv-1',
          changedAt: '2026-12-03T11:00:00.000Z',
        },
      ],
    }}
    onBackToCourse={() => {}}
    onSelectSubmission={() => {}}
    onOpenPublishModal={() => {}}
  />,
);
check(
  'CBTL KGC (SCR-EG-04 sửa sau công bố): hiện ô lý do điều chỉnh >= 10 ký tự, bôi đỏ điểm và lưu vết điểm cũ (BR-11)',
  cbtlKgcPostPublishHtml.includes('Lý do điều chỉnh điểm sau công bố') &&
    cbtlKgcPostPublishHtml.includes('(Điểm cũ: 2.0 đ)') &&
    cbtlKgcPostPublishHtml.includes('Nhật ký điều chỉnh điểm sau công bố') &&
    cbtlKgcPostPublishHtml.includes('Lưu điều chỉnh điểm (Bôi đỏ)'),
);

const cbtlCbdModalHtml = renderToStaticMarkup(
  <PublishScoresModal
    open={true}
    assignmentTitle={MOCK_ESSAY_ASSIGNMENT.title}
    submissions={MOCK_SUBMISSION_LIST.submissions}
    onConfirmPublish={() => {}}
    onClose={() => {}}
  />,
);
check(
  'CBTL CBD (SCR-EG-03-M1): hiện 2 bài hợp lệ công bố, giữ lại bài Chấm lỗi (Lê Thu Hương) và không vẽ phổ điểm (Mục 3.2)',
  cbtlCbdModalHtml.includes('Công bố các bài hợp lệ (2 bài)') &&
    cbtlCbdModalHtml.includes('Lê Thu Hương') &&
    cbtlCbdModalHtml.includes('Chấm lỗi') &&
    !cbtlCbdModalHtml.includes('Điểm trung bình lớp') &&
    !cbtlCbdModalHtml.includes('Điểm cao nhất'),
);

const cbtlListStudentHtml = renderToStaticMarkup(
  <EssayAssignmentListPanel
    role="student"
    assignments={[
      { ...MOCK_ESSAY_ASSIGNMENT, id: 'a-draft', title: 'Đề nháp ẩn với SV', status: 'draft' },
      MOCK_ESSAY_ASSIGNMENT,
    ]}
  />,
);
check(
  'CBTL Danh sách bài tập lớp: nhánh sinh viên tự lọc ẩn bài draft và chỉ hiện bài đã xuất bản',
  cbtlListStudentHtml.includes(MOCK_ESSAY_ASSIGNMENT.title) &&
    !cbtlListStudentHtml.includes('Đề nháp ẩn với SV'),
);

// 13.4. Tệp PDF đính kèm đề bài (`promptAttachment` — 2026-12-05-01)
const mauAttachment = {
  fileName: 'DeBai_CayAVL_MinhHoa.pdf',
  sizeBytes: 1572864, // 1.50 MB
};

check(
  'CBTL Đính kèm đề bài (SCR-EG-01 rỗng): hiện nút Tải lên tệp PDF, chưa hiện Thay tệp',
  cbtlTdbNoOutcomesHtml.includes('Tải lên tệp PDF') &&
    !cbtlTdbNoOutcomesHtml.includes('Thay tệp'),
);

const cbtlTdbWithAttachmentHtml = renderToStaticMarkup(
  <EssayAssignmentConfig
    initialAssignment={{
      ...MOCK_ESSAY_ASSIGNMENT,
      status: 'draft',
      promptAttachment: mauAttachment,
    }}
    initialRubric={MOCK_ESSAY_RUBRIC}
    outcomes={[]}
    onDownloadPromptAttachment={() => {}}
    onCancel={() => {}}
  />,
);
check(
  'CBTL Đính kèm đề bài (SCR-EG-01 đã có tệp): hiện tên tệp, cỡ 1.50 MB, nút Tải xuống, Thay tệp và Gỡ',
  cbtlTdbWithAttachmentHtml.includes('DeBai_CayAVL_MinhHoa.pdf') &&
    cbtlTdbWithAttachmentHtml.includes('(1.50 MB)') &&
    cbtlTdbWithAttachmentHtml.includes('Tải xuống') &&
    cbtlTdbWithAttachmentHtml.includes('Thay tệp') &&
    cbtlTdbWithAttachmentHtml.includes('Gỡ'),
);

const cbtlSvWithAttachmentHtml = renderToStaticMarkup(
  <StudentEssayWorkspace
    view={{
      ...MOCK_STUDENT_NOT_SUBMITTED_VIEW,
      assignment: {
        ...MOCK_STUDENT_NOT_SUBMITTED_VIEW.assignment,
        promptAttachment: mauAttachment,
      },
    }}
    nowIso="2026-12-03T15:00:00.000Z"
    onBackToCourse={() => {}}
    onDownloadPromptAttachment={() => {}}
  />,
);
check(
  'CBTL Đính kèm đề bài (SCR-EG-02 sinh viên): hiện tên tệp, cỡ 1.50 MB và nút Tải tệp đề bài',
  cbtlSvWithAttachmentHtml.includes('DeBai_CayAVL_MinhHoa.pdf') &&
    cbtlSvWithAttachmentHtml.includes('(1.50 MB)') &&
    cbtlSvWithAttachmentHtml.includes('Tải tệp đề bài'),
);

const cbtlKgcWithAttachmentHtml = renderToStaticMarkup(
  <EssayGradingWorkspace
    assignment={{
      ...MOCK_ESSAY_ASSIGNMENT,
      promptAttachment: mauAttachment,
    }}
    submissions={[
      ...MOCK_SUBMISSION_LIST.submissions,
      {
        submissionId: null,
        studentId: 'stu-unsubmitted-1',
        studentCode: '20210999',
        studentName: 'Phạm Văn Chưa Nộp',
        status: 'not_submitted',
        isLate: false,
        submittedAt: null,
        aiTotalScore: null,
        finalTotalScore: null,
        changedAfterPublish: false,
        gradingError: null,
      },
    ]}
    totalStudents={49}
    activeSubmissionId="sub-1"
    detail={MOCK_SUBMISSION_DETAIL}
    onBackToCourse={() => {}}
    onSelectSubmission={() => {}}
    onDownloadPromptAttachment={() => {}}
    onOpenPublishModal={() => {}}
  />,
);
check(
  'CBTL Đính kèm đề bài (SCR-EG-04 giảng viên): hiện nút tải tệp đính kèm đề bài và chịu được dòng roster chưa nộp (submissionId=null)',
  cbtlKgcWithAttachmentHtml.includes('DeBai_CayAVL_MinhHoa.pdf') &&
    cbtlKgcWithAttachmentHtml.includes('(1.50 MB)') &&
    cbtlKgcWithAttachmentHtml.includes('Phạm Văn Chưa Nộp'),
);

// 13.5. Bôi đỏ đúng dòng tiêu chí sửa sau công bố (`cs.changedAfterPublish`) & tải PDF bài nộp (`fileType === 'pdf'`)
const soDongDaSua = (cbtlSvPublishedRedHtml.match(/>Đã sửa</g) ?? []).length;
const soOChinhSuaDo = (cbtlSvPublishedRedHtml.match(/<td[^>]*text-red-700/g) ?? []).length;
check(
  'CBTL Bôi đỏ theo tiêu chí (SCR-EG-02): chỉ bôi đỏ đúng 1/3 dòng tiêu chí có cs.changedAfterPublish=true (C1.2), không bôi đỏ oan 2 dòng còn lại',
  soDongDaSua === 1 && soOChinhSuaDo === 1,
  `soDongDaSua=${soDongDaSua}, soOChinhSuaDo=${soOChinhSuaDo}`,
);

const cbtlSvPdfSubHtml = renderToStaticMarkup(
  <StudentEssayWorkspace
    view={{
      ...MOCK_STUDENT_PUBLISHED_VIEW,
      submission: {
        ...MOCK_STUDENT_PUBLISHED_VIEW.submission!,
        contentText: null,
        fileName: 'BaiLam_NguyenVanAn_20210001.pdf',
        fileType: 'pdf',
      },
    }}
    nowIso="2026-12-04T10:00:00.000Z"
    onBackToCourse={() => {}}
    onDownloadSubmissionFile={() => {}}
  />,
);
check(
  'CBTL Tải PDF bài nộp (SCR-EG-02 sinh viên): khi fileType=pdf hiện tên tệp và nút Tải tệp bài nộp',
  cbtlSvPdfSubHtml.includes('BaiLam_NguyenVanAn_20210001.pdf') &&
    cbtlSvPdfSubHtml.includes('Tải tệp bài nộp'),
);

const cbtlKgcPdfSubHtml = renderToStaticMarkup(
  <EssayGradingWorkspace
    assignment={MOCK_ESSAY_ASSIGNMENT}
    submissions={MOCK_SUBMISSION_LIST.submissions}
    totalStudents={48}
    activeSubmissionId="sub-1"
    detail={{
      ...MOCK_SUBMISSION_DETAIL,
      submission: {
        ...MOCK_SUBMISSION_DETAIL.submission,
        contentText: null,
        fileName: 'BaiLam_NguyenVanAn_20210001.pdf',
        fileType: 'pdf',
      },
    }}
    onBackToCourse={() => {}}
    onSelectSubmission={() => {}}
    onDownloadSubmissionFile={() => {}}
    onOpenPublishModal={() => {}}
  />,
);
check(
  'CBTL Tải PDF bài nộp (SCR-EG-04 giảng viên): khi fileType=pdf hiện nút Tải tệp PDF bài nộp và hướng dẫn mở tệp gốc',
  cbtlKgcPdfSubHtml.includes('BaiLam_NguyenVanAn_20210001.pdf') &&
    cbtlKgcPdfSubHtml.includes('Tải tệp PDF bài nộp') &&
    cbtlKgcPdfSubHtml.includes('Sinh viên nộp bài dưới dạng tệp PDF'),
);

// ------------------------------------------------------------------ LTHT (Sprint 7)
const lthtBlockedAttemptHtml = renderToStaticMarkup(
  <PathGoalScreen
    eligibility={MOCK_ELIGIBILITY_BLOCKED_ATTEMPT}
    targetScore={8.5}
    durationWeeks={4}
    hoursPerWeek={6}
    onChangeParams={() => {}}
    onSubmit={() => {}}
    submitting={false}
    isGenerating={false}
    infeasibleHours={null}
    onDismissInfeasible={() => {}}
    errorMessage={null}
    onGoToExams={() => {}}
  />,
);
check(
  'LTHT (SCR-LP-01 E-LP-01): chưa đủ bài kiểm tra hiện thông báo và nút Làm bài kiểm tra ngay',
  lthtBlockedAttemptHtml.includes('hoàn thành ít nhất 01 bài kiểm tra trắc nghiệm') &&
    lthtBlockedAttemptHtml.includes('Làm bài kiểm tra ngay'),
);

const lthtBlockedMaterialHtml = renderToStaticMarkup(
  <PathGoalScreen
    eligibility={MOCK_ELIGIBILITY_BLOCKED_NO_MATERIAL}
    targetScore={8.5}
    durationWeeks={4}
    hoursPerWeek={6}
    onChangeParams={() => {}}
    onSubmit={() => {}}
    submitting={false}
    isGenerating={false}
    infeasibleHours={null}
    onDismissInfeasible={() => {}}
    errorMessage={null}
  />,
);
check(
  'LTHT (SCR-LP-01 NO_MATERIAL): lớp chưa có đủ học liệu hiện thông báo chặn',
  lthtBlockedMaterialHtml.includes('Lớp học phần chưa có đủ học liệu để AI lập lộ trình học tập.'),
);

const lthtBlockedQuotaHtml = renderToStaticMarkup(
  <PathGoalScreen
    eligibility={MOCK_ELIGIBILITY_BLOCKED_QUOTA}
    targetScore={8.5}
    durationWeeks={4}
    hoursPerWeek={6}
    onChangeParams={() => {}}
    onSubmit={() => {}}
    submitting={false}
    isGenerating={false}
    infeasibleHours={null}
    onDismissInfeasible={() => {}}
    errorMessage={null}
  />,
);
check(
  'LTHT (SCR-LP-01 E-LP-03): hết 3 lượt tạo trong kỳ hiện đúng thông báo hạn mức',
  lthtBlockedQuotaHtml.includes('Bạn đã sử dụng hết 3 lượt tạo lộ trình học tập trong học kỳ này.') &&
    lthtBlockedQuotaHtml.includes('Còn 0/3 lượt tạo trong kỳ'),
);

const lthtInfeasibleHtml = renderToStaticMarkup(
  <PathGoalScreen
    eligibility={MOCK_ELIGIBILITY_READY}
    targetScore={8.5}
    durationWeeks={4}
    hoursPerWeek={6}
    onChangeParams={() => {}}
    onSubmit={() => {}}
    submitting={false}
    isGenerating={false}
    infeasibleHours={9}
    onDismissInfeasible={() => {}}
    errorMessage={null}
  />,
);
check(
  'LTHT (SCR-LP-01 LP_INFEASIBLE): hiện quota 2/3 và hộp cảnh báo khả thi với 9 giờ/tuần',
  lthtInfeasibleHtml.includes('Còn 2/3 lượt tạo trong kỳ') &&
    lthtInfeasibleHtml.includes('Điều chỉnh lên 9 giờ/tuần') &&
    lthtInfeasibleHtml.includes('Vẫn tiếp tục tạo'),
);

const lthtGeneratingHtml = renderToStaticMarkup(
  <PathGoalScreen
    eligibility={MOCK_ELIGIBILITY_READY}
    targetScore={8.5}
    durationWeeks={4}
    hoursPerWeek={6}
    onChangeParams={() => {}}
    onSubmit={() => {}}
    submitting={false}
    isGenerating={true}
    infeasibleHours={null}
    onDismissInfeasible={() => {}}
    errorMessage={null}
  />,
);
const lthtErrorRetryHtml = renderToStaticMarkup(
  <PathGoalScreen
    eligibility={MOCK_ELIGIBILITY_READY}
    targetScore={8.5}
    durationWeeks={4}
    hoursPerWeek={6}
    onChangeParams={() => {}}
    onSubmit={() => {}}
    submitting={false}
    isGenerating={false}
    infeasibleHours={null}
    onDismissInfeasible={() => {}}
    errorMessage="Hệ thống AI đang bận hoặc gặp sự cố khi tạo lộ trình. Vui lòng thử lại sau ít phút (lượt tạo của bạn không bị trừ)."
  />,
);
check(
  'LTHT (SCR-LP-01 Generating & E-LP-04): hiện trạng thái chờ AI và giữ nguyên 3 tham số khi lỗi',
  lthtGeneratingHtml.includes('Đang khởi tạo lộ trình học tập cá nhân hóa') &&
    lthtGeneratingHtml.includes('8.5 điểm') &&
    lthtErrorRetryHtml.includes('lượt tạo của bạn không bị trừ') &&
    lthtErrorRetryHtml.includes('value="8.5"'),
);

const mockTutorChat = {
  messages: [],
  quota: { remaining: 15, limit: 20 },
  streaming: false,
  send: () => {},
  stop: () => {},
};

const lthtTimelineHtml = renderToStaticMarkup(
  <PathTimelineScreen
    path={MOCK_ACTIVE_PATH}
    usedQuota={1}
    quotaLimit={3}
    tutorAvailable={true}
    chat={mockTutorChat}
    completingTopicId={null}
    actionError={null}
    onOpenReading={() => {}}
    onCompleteWeek={() => {}}
  />,
);
check(
  'LTHT (SCR-LP-02 Regression): đủ 3 trạng thái tuần, nút hoàn thành, và KHÔNG có tính năng đã cắt',
  lthtTimelineHtml.includes('Đã hoàn thành') &&
    lthtTimelineHtml.includes('Đang học') &&
    lthtTimelineHtml.includes('Chưa mở khóa') &&
    lthtTimelineHtml.includes('Còn 2/3 lượt tạo trong kỳ') &&
    lthtTimelineHtml.includes('Tôi đã hoàn thành tuần này') &&
    !lthtTimelineHtml.includes('Bắt đầu kiểm chứng') &&
    !lthtTimelineHtml.includes('Tái cân bằng') &&
    !lthtTimelineHtml.includes('Tạo lại lộ trình') &&
    !lthtTimelineHtml.includes('Xem lịch sử') &&
    !lthtTimelineHtml.includes('Cần ôn tập lại'),
);

check(
  'LTHT (SCR-LP-02 Task 1): tuần Đang học hiện tên tài liệu, khoảng trang và nút Mở tài liệu trang 12',
  lthtTimelineHtml.includes('Slide_Chuong2_RabbitMQ.pdf (trang 12–24)') &&
    lthtTimelineHtml.includes('Mở tài liệu trang 12'),
);

check(
  'LTHT (SCR-LP-02 Task 2): tuần Đang học hiện câu hỏi gợi ý và nút Hỏi Trợ giảng về chủ đề này',
  lthtTimelineHtml.includes('Giải thích cơ chế Exchange và Routing Key trong RabbitMQ.') &&
    lthtTimelineHtml.includes('Hỏi Trợ giảng về chủ đề này'),
);

const lthtNoTutorHtml = renderToStaticMarkup(
  <PathTimelineScreen
    path={MOCK_ACTIVE_PATH}
    usedQuota={1}
    quotaLimit={3}
    tutorAvailable={false}
    chat={mockTutorChat}
    completingTopicId={null}
    actionError={null}
    onOpenReading={() => {}}
    onCompleteWeek={() => {}}
  />,
);
check(
  'LTHT (SCR-LP-02 tutorAvailable=false): ẩn nút Hỏi Trợ giảng và hiện thông báo tắt trợ giảng',
  !lthtNoTutorHtml.includes('Hỏi Trợ giảng về chủ đề này') &&
    lthtNoTutorHtml.includes('Tính năng Trợ giảng AI hiện đang tắt ở lớp học phần này.'),
);

const lthtCompletedAllHtml = renderToStaticMarkup(
  <PathTimelineScreen
    path={{
      ...MOCK_ACTIVE_PATH,
      status: 'completed',
      progressPercent: 100,
      topics: MOCK_ACTIVE_PATH.topics.map((t) => ({ ...t, status: 'completed' })),
    }}
    usedQuota={1}
    quotaLimit={3}
    tutorAvailable={true}
    chat={mockTutorChat}
    completingTopicId={null}
    actionError={null}
    onOpenReading={() => {}}
    onCompleteWeek={() => {}}
  />,
);
check(
  'LTHT (SCR-LP-02 Completed): hoàn thành toàn bộ tuần hiện thông báo chúc mừng',
  lthtCompletedAllHtml.includes('Chúc mừng! Bạn đã hoàn thành toàn bộ 3 tuần trong lộ trình học tập.'),
);

const sai = RA.filter(([, d]) => !d);
for (const [nhan, dat, chiTiet] of RA) {
  console.log(dat ? `  OK   ${nhan}` : `  SAI  ${nhan}${chiTiet ? ' — ' + chiTiet : ''}`);
}
console.log(`\nKết quả: ${RA.length - sai.length} đúng, ${sai.length} sai`);
process.exit(sai.length === 0 ? 0 : 1);
