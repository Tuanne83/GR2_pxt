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

const sai = RA.filter(([, d]) => !d);
for (const [nhan, dat, chiTiet] of RA) {
  console.log(dat ? `  OK   ${nhan}` : `  SAI  ${nhan}${chiTiet ? ' — ' + chiTiet : ''}`);
}
console.log(`\nKết quả: ${RA.length - sai.length} đúng, ${sai.length} sai`);
process.exit(sai.length === 0 ? 0 : 1);
