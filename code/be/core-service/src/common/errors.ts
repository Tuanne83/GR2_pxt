// TỆP SINH TỰ ĐỘNG — KHÔNG SỬA TAY.
// Nguồn: docs/{feature}/srs/fc/FC.*.md
// Sinh lại: node code/scripts/gen-errors.mjs
// Sửa câu thông báo thì sửa trong tài liệu rồi chạy lại script.

export interface AppErrorEntry {
  /** Phân hệ sở hữu mã lỗi này */
  module: string;
  /** Câu thông báo tiếng Việt, nguyên văn theo đặc tả */
  message: string;
  /** File đặc tả gốc, để tra khi cần sửa */
  source: string;
}

export const APP_ERRORS = {
  'E-AU-01': {
    module: 'AUTH',
    message: 'Thông tin đăng nhập hoặc mật khẩu không chính xác. Vui lòng kiểm tra lại.',
    source: 'docs/project-overview/srs/MD.AUTH.md',
  },
  'E-AU-02': {
    module: 'AUTH',
    message: 'Tài khoản của bạn hiện đang bị khóa hoặc mật khẩu khởi tạo tạm thời đã hết hạn (quá 30 ngày). Vui lòng liên hệ Quản trị viên hệ thống để được hỗ trợ.',
    source: 'docs/project-overview/srs/MD.AUTH.md',
  },
  'E-AU-03': {
    module: 'AUTH',
    message: 'Mật khẩu mới phải có độ dài từ 9 đến 64 ký tự (trên 8 ký tự), không chứa khoảng trắng, khác mật khẩu hiện tại và khớp với mật khẩu xác nhận.',
    source: 'docs/project-overview/srs/MD.AUTH.md',
  },
  'E-AU-04': {
    module: 'AUTH',
    message: 'Mật khẩu hiện tại không chính xác. Vui lòng kiểm tra lại.',
    source: 'docs/project-overview/srs/MD.AUTH.md',
  },
  'E-AU-05': {
    module: 'AUTH',
    message: 'Mã định danh hoặc Email tổ chức đã tồn tại trên hệ thống. Vui lòng kiểm tra lại.',
    source: 'docs/project-overview/srs/MD.AUTH.md',
  },
  'E-AU-06': {
    module: 'AUTH',
    message: 'Tệp danh sách không đúng định dạng (.xlsx, .csv), không có dữ liệu (hoặc vượt quá 10MB / 500 dòng) hoặc thiếu cột thông tin bắt buộc. Vui lòng tải tệp mẫu chuẩn.',
    source: 'docs/project-overview/srs/MD.AUTH.md',
  },
  'E-AU-07': {
    module: 'AUTH',
    message: 'Không thể khóa tài khoản Quản trị viên đang đăng nhập hoặc tài khoản Giảng viên đang phụ trách {K} lớp học phần đang mở. Vui lòng phân công giảng viên thay thế cho các lớp học phần đó trước khi khóa tài khoản.',
    source: 'docs/project-overview/srs/MD.AUTH.md',
  },
  'E-AU-08': {
    module: 'AUTH',
    message: 'Bạn không có quyền truy cập vào chức năng này.',
    source: 'docs/project-overview/srs/MD.AUTH.md',
  },
  'E-EG-01': {
    module: 'CBTL',
    message: 'Thời gian không hợp lệ: Hạn nộp phải lớn hơn thời điểm hiện tại, Hạn đóng phải lớn hơn hoặc bằng Hạn nộp và Thời hạn phúc khảo từ 1 đến 30 ngày.',
    source: 'docs/ai-essay-grading/srs/MD.CBTL.md',
  },
  'E-EG-02': {
    module: 'CBTL',
    message: 'Bài của bạn đang được chấm hoặc đã được chấm nên không thể nộp lại.',
    source: 'docs/ai-essay-grading/srs/fc/FC.CBTL.LNB.md',
  },
  'E-EG-03': {
    module: 'CBTL',
    message: 'Bài tập đã đóng nhận bài lúc {Giờ_đóng}. Bạn không thể nộp thêm.',
    source: 'docs/ai-essay-grading/srs/fc/FC.CBTL.LNB.md',
  },
  'E-EG-04': {
    module: 'CBTL',
    message: 'Tệp vượt quá 20 MB hoặc không đúng định dạng cho phép. Vui lòng chọn tệp hợp lệ nhỏ hơn 20 MB.',
    source: 'docs/ai-essay-grading/srs/fc/FC.CBTL.LNB.md',
  },
  'E-EG-06': {
    module: 'CBTL',
    message: 'Chưa chấm được bài sau 3 lần thử. Vui lòng chọn Chấm lại hoặc chấm thủ công.',
    source: 'docs/ai-essay-grading/srs/MD.CBTL.md',
  },
  'E-LM-01': {
    module: 'LMSC',
    message: 'Mã danh mục (Học kỳ / Khoa-Viện / Môn học) đã tồn tại trong hệ thống. Vui lòng nhập mã khác.',
    source: 'docs/project-overview/srs/fc/FC.LMSC.DMH.md',
  },
  'E-LM-02': {
    module: 'LMSC',
    message: 'Thông tin không hợp lệ: Ngày kết thúc học kỳ phải sau ngày bắt đầu và Số tín chỉ môn học phải là số nguyên từ 1 đến 10.',
    source: 'docs/project-overview/srs/fc/FC.LMSC.DMH.md',
  },
  'E-LM-03': {
    module: 'LMSC',
    message: 'Không thể xóa danh mục đã có lớp học phần hoặc dữ liệu tham chiếu trên hệ thống.',
    source: 'docs/project-overview/srs/MD.LMSC.md',
  },
  'E-LM-04': {
    module: 'LMSC',
    message: 'Mã lớp học phần đã tồn tại trong học kỳ đang chọn. Vui lòng nhập mã lớp khác.',
    source: 'docs/project-overview/srs/MD.LMSC.md',
  },
  'E-LM-05': {
    module: 'LMSC',
    message: 'Thông tin phân công giảng viên không hợp lệ hoặc Sĩ số tối đa nằm ngoài phạm vi cho phép (1–300 và không nhỏ hơn sĩ số hiện tại).',
    source: 'docs/project-overview/srs/fc/FC.LMSC.MLH.md',
  },
  'E-LM-06': {
    module: 'LMSC',
    message: 'Số lượng sinh viên sau khi thêm ({Tổng}) vượt quá sĩ số tối đa của lớp học phần ({Sĩ số tối đa} sinh viên). Vui lòng kiểm tra lại danh sách hoặc điều chỉnh sĩ số tối đa của lớp.',
    source: 'docs/project-overview/srs/MD.LMSC.md',
  },
  'E-LM-07': {
    module: 'LMSC',
    message: 'Bạn không có quyền truy cập vào không gian lớp học phần này.',
    source: 'docs/project-overview/srs/MD.LMSC.md',
  },
  'E-LM-08': {
    module: 'LMSC',
    message: 'Thông số hạn mức không hợp lệ. Vui lòng nhập số nguyên dương nằm trong ngưỡng an toàn vận hành của từng trường.',
    source: 'docs/project-overview/srs/MD.LMSC.md',
  },
  'E-LM-09': {
    module: 'LMSC',
    message: 'Phân hệ AI này hiện đang tạm ngưng bảo trì hoặc chưa được kích hoạt cho lớp học phần của bạn. Các chức năng học tập cốt lõi và tra cứu kết quả đã công bố vẫn hoạt động bình thường.',
    source: 'docs/project-overview/srs/fc/FC.LMSC.KGL.md',
  },
  'E-LM-10': {
    module: 'LMSC',
    message: 'Tệp tài liệu không hợp lệ. Vui lòng chọn tệp PDF, Word (.docx) hoặc Text (.txt) với dung lượng không vượt quá {Giới hạn} MB.',
    source: 'docs/project-overview/srs/fc/FC.LMSC.TLH.md',
  },
  'E-LM-11': {
    module: 'LMSC',
    message: 'Mã chương đã tồn tại trong môn học hoặc thông tin chương không hợp lệ (mã tối đa 10 ký tự, tên từ 1 đến 150 ký tự).',
    source: 'docs/project-overview/srs/fc/FC.LMSC.DMC.md',
  },
  'E-LM-12': {
    module: 'LMSC',
    message: 'Bạn không được phân công giảng dạy lớp học phần đang hoạt động nào của môn học này nên không thể sửa danh mục chương.',
    source: 'docs/project-overview/srs/fc/FC.LMSC.DMC.md',
  },
  'E-LM-13': {
    module: 'LMSC',
    message: 'Tệp đề cương phải có định dạng .pdf hoặc .docx và không vượt quá {N} MB.',
    source: 'docs/project-overview/srs/fc/FC.LMSC.CDR.md',
  },
  'E-LM-14': {
    module: 'LMSC',
    message: 'Danh sách chuẩn đầu ra chưa hợp lệ. Vui lòng kiểm tra lại các dòng được đánh dấu.',
    source: 'docs/project-overview/srs/fc/FC.LMSC.CDR.md',
  },
  'E-LM-15': {
    module: 'LMSC',
    message: 'Không thể bóc tách chuẩn đầu ra do dịch vụ xử lý đang bận. Vui lòng nhấn \'Thử lại\' hoặc nhập danh sách bằng tay.',
    source: 'docs/project-overview/srs/fc/FC.LMSC.CDR.md',
  },
  'E-LP-01': {
    module: 'LTHT',
    message: 'Bạn cần hoàn thành ít nhất 1 bài kiểm tra trắc nghiệm trong môn học để AI có dữ liệu phân tích năng lực ban đầu.',
    source: 'docs/ai-learning-path/srs/MD.LTHT.md',
  },
  'E-LP-02': {
    module: 'LTHT',
    // Đã sửa 2026-12-06: câu cũ ("Bạn đạt {Điểm}/10...") là thông báo trượt
    // bài kiểm chứng năng lực của FC.LTHT.KCN — đã cắt khỏi phạm vi (xem
    // sprint-roadmap2.md Mục 4.6). `E-LP-02` còn lại CHỈ nghĩa biên tham số
    // mục tiêu (BR-02), đúng câu `path_errors.json` của ai-path-service.
    // Core tự chặn biên này bằng lỗi theo trường ở DTO (path.dto.ts) nên mã
    // này hiếm khi tới tay người dùng qua Core — chỉ trồi lên khi dịch vụ AI
    // nhận một yêu cầu không qua Core kiểm trước.
    message: 'Thông số mục tiêu không hợp lệ. Vui lòng nhập điểm từ 5.0–10.0, thời hạn 1–16 tuần và thời lượng 1–40 giờ/tuần.',
    source: 'docs/ai-learning-path/srs/MD.LTHT.md',
  },
  'E-LP-03': {
    module: 'LTHT',
    message: 'Bạn đã sử dụng hết số lần tạo lại lộ trình cho môn học này (tối đa 3 lần/kỳ).',
    source: 'docs/ai-learning-path/srs/MD.LTHT.md',
  },
  'E-LP-04': {
    module: 'LTHT',
    message: 'Hệ thống chưa thể thiết lập lộ trình lúc này do đường truyền AI gián đoạn. Vui lòng bấm Thử lại.',
    source: 'docs/ai-learning-path/srs/MD.LTHT.md',
  },
  'E-LP-05': {
    module: 'LTHT',
    message: 'Ngân hàng câu hỏi ôn tập của chủ đề này hiện chưa đủ số lượng tối thiểu (dưới 5 câu). Bạn có thể tự xác nhận sau khi đã đọc kỹ tài liệu.',
    source: 'docs/ai-learning-path/srs/fc/FC.LTHT.KCN.md',
  },
  'E-QG-01': {
    module: 'QLTN',
    message: 'Tệp không hợp lệ. Vui lòng chọn tệp định dạng PDF, Word (.docx) hoặc Text (.txt) với dung lượng ≤ 20 MB.',
    source: 'docs/ai-quiz-generation/srs/MD.QLTN.md',
  },
  'E-QG-02': {
    module: 'QLTN',
    message: 'Tệp PDF không chứa dữ liệu văn bản đọc được (tệp scan thuần ảnh). Vui lòng sử dụng tệp văn bản số hóa.',
    source: 'docs/ai-quiz-generation/srs/MD.QLTN.md',
  },
  'E-QG-03': {
    module: 'QLTN',
    message: 'Khoảng trang không hợp lệ. Trang bắt đầu và trang kết thúc phải nằm trong phạm vi từ 1 đến {tong_so_trang} và cách nhau không quá 100 trang.',
    source: 'docs/ai-quiz-generation/srs/MD.QLTN.md',
  },
  'E-QG-04': {
    module: 'QLTN',
    message: 'Tổng tỷ lệ phân bổ theo thang Bloom phải bằng chính xác 100% (Hiện tại: {tong_phan_tram}%).',
    source: 'docs/ai-quiz-generation/srs/MD.QLTN.md',
  },
  'E-QG-05': {
    module: 'QLTN',
    message: 'Bộ câu hỏi này đang được {ten_giang_vien} chỉnh sửa. Vui lòng quay lại sau.',
    source: 'docs/ai-quiz-generation/srs/MD.QLTN.md',
  },
  'E-QG-06': {
    module: 'QLTN',
    message: 'Tệp tài liệu có dấu hiệu lỗi font mã hóa (ký tự hiển thị sai/rác vượt 30%). Vui lòng kiểm tra lại tệp gốc hoặc chuyển đổi sang định dạng Word.',
    source: 'docs/ai-quiz-generation/srs/MD.QLTN.md',
  },
  'E-QG-07': {
    module: 'QLTN',
    message: 'Câu hỏi số {so_thu_tu} chưa được chọn đáp án đúng. Vui lòng chọn ít nhất 1 đáp án đúng.',
    source: 'docs/ai-quiz-generation/srs/MD.QLTN.md',
  },
  'E-QG-08': {
    module: 'QLTN',
    message: 'Câu hỏi số {so_thu_tu} chưa gắn chuẩn đầu ra',
    source: 'docs/ai-quiz-generation/srs/fc/FC.QLTN.LNH.md',
  },
  'E-QG-09': {
    module: 'QLTN',
    message: 'Bộ câu hỏi không còn câu hợp lệ để xuất bản. Vui lòng thêm ít nhất một câu hỏi.',
    source: 'docs/ai-quiz-generation/srs/MD.QLTN.md',
  },
  'E-QG-10': {
    module: 'QLTN',
    message: 'Tài liệu đã đạt giới hạn 20 lần sinh đề. Vui lòng sử dụng tài liệu khác.',
    source: 'docs/ai-quiz-generation/srs/MD.QLTN.md',
  },
  'E-QG-11': {
    module: 'QLTN',
    message: 'Dịch vụ sinh đề hiện không khả dụng. Vui lòng thử lại sau.',
    source: 'docs/ai-quiz-generation/srs/MD.QLTN.md',
  },
  'E-TR-01': {
    module: 'TGAR',
    message: 'Câu hỏi của bạn quá dài (tối đa 1.000 ký tự). Vui lòng rút gọn ý chính để trợ giảng hỗ trợ tốt nhất.',
    source: 'docs/ai-learning-path/srs/fc/FC.LTHT.HTG.md',
  },
  'E-TR-02': {
    module: 'TGAR',
    message: 'Bạn đã sử dụng hết 50 lượt hỏi trong ngày hôm nay. Hạn mức sẽ được làm mới vào lúc 00:00 ngày mai.',
    source: 'docs/ai-learning-path/srs/fc/FC.LTHT.HTG.md',
  },
  'E-TR-03': {
    module: 'TGAR',
    message: 'Câu hỏi này nằm ngoài tài liệu của lớp nên mình không thể trả lời chắc chắn. Bạn vui lòng tham khảo thêm tài liệu môn học hoặc thảo luận cùng giảng viên nhé!',
    source: 'docs/ai-learning-path/srs/fc/FC.LTHT.HTG.md',
  },
  'E-TR-04': {
    module: 'TGAR',
    message: 'File tài liệu không hợp lệ. Vui lòng tải lên file PDF có chứa văn bản số (dung lượng dưới 50MB).',
    source: 'docs/ai-tutor-rag/srs/MD.TGAR.md',
  },
  'E-TR-05': {
    module: 'TGAR',
    message: 'Hệ thống phản hồi chậm do quá tải mạng. Vui lòng bấm \'Thử lại\' hoặc đổi câu hỏi khác.',
    source: 'docs/ai-learning-path/srs/fc/FC.LTHT.HTG.md',
  },
  'E-TR-06': {
    module: 'TGAR',
    message: 'Tài liệu bài giảng này đã được Giảng viên cập nhật hoặc gỡ bỏ sau thời điểm câu trả lời được tạo. Dưới đây là nguyên văn đoạn trích dẫn tại Trang {X} đã được hệ thống lưu lại:',
    source: 'docs/ai-tutor-rag/srs/fc/FC.TGAR.TDP.md',
  },
} as const satisfies Record<string, AppErrorEntry>;

export type AppErrorCode = keyof typeof APP_ERRORS;

/** Lấy câu thông báo theo mã. Mã lạ trả về câu chung thay vì ném lỗi. */
export function errorMessage(code: string): string {
  return (APP_ERRORS as Record<string, AppErrorEntry>)[code]?.message
    ?? 'Đã có lỗi xảy ra. Vui lòng thử lại.';
}

export function isAppErrorCode(code: string): code is AppErrorCode {
  return code in APP_ERRORS;
}
