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

const sai = RA.filter(([, d]) => !d);
for (const [nhan, dat, chiTiet] of RA) {
  console.log(dat ? `  OK   ${nhan}` : `  SAI  ${nhan}${chiTiet ? ' — ' + chiTiet : ''}`);
}
console.log(`\nKết quả: ${RA.length - sai.length} đúng, ${sai.length} sai`);
process.exit(sai.length === 0 ? 0 : 1);
