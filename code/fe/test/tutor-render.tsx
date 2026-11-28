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
import { TutorChatPanel, type ChatMessage } from '../src/components/tutor/TutorChatPanel';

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
      { materialId: 'm1', fileName: 'co-chu.pdf', pageNumber: 2, label: 'co-chu.pdf, trang 2' },
    ],
  },
];
const html = dung({ ...CO_BAN, messages: xong, quota: { remaining: 49, limit: 50 } });
check('hiện thẻ trích dẫn trang 1', html.includes('co-chu.pdf, trang 1'));
check('hiện cả thẻ trang 2 (nhiều thẻ)', html.includes('co-chu.pdf, trang 2'));
check('hiện nhãn Dựa trên tài liệu', html.includes('Dựa trên co-chu.pdf'));
check('hết truyền thì KHÔNG còn nút Dừng', !html.includes('Dừng phản hồi'));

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

const sai = RA.filter(([, d]) => !d);
for (const [nhan, dat, chiTiet] of RA) {
  console.log(dat ? `  OK   ${nhan}` : `  SAI  ${nhan}${chiTiet ? ' — ' + chiTiet : ''}`);
}
console.log(`\nKết quả: ${RA.length - sai.length} đúng, ${sai.length} sai`);
process.exit(sai.length === 0 ? 0 : 1);
