import { HttpStatus } from '@nestjs/common';

/**
 * Mã lỗi TẦNG HỆ THỐNG — viết tay, KHÔNG thuộc danh mục đặc tả.
 *
 * Tài liệu nghiệp vụ chỉ định nghĩa mã cho những nhánh lỗi đã được phân tích
 * (`E-AU-*`, `E-LM-*`, `E-QG-*`, `E-EG-*`, `E-LP-*`, `E-TR-*`). Nó không có —
 * và không nên có — mã chung cho "đầu vào không hợp lệ" hay "lỗi hệ thống".
 *
 * Vì vậy dùng tiền tố riêng `E-SYS-*` thay vì chiếm dụng một mã nghiệp vụ
 * đang mang nghĩa khác. Phía giao diện, `errorMessage()` không tìm thấy mã lạ
 * sẽ tự trả câu chung — đúng hành vi mong muốn.
 *
 * Thấy mã `E-SYS-*` trong log nghĩa là có nhánh lỗi chưa gắn mã đặc tả.
 * Cách xử lý đúng: bổ sung mã vào FC rồi ném `AppException` với mã đó.
 */
export const SYSTEM_ERRORS: Record<number, { code: string; message: string }> = {
  [HttpStatus.BAD_REQUEST]: {
    code: 'E-SYS-400',
    message: 'Dữ liệu gửi lên không hợp lệ. Vui lòng kiểm tra lại.',
  },
  [HttpStatus.UNAUTHORIZED]: {
    code: 'E-SYS-401',
    message: 'Phiên làm việc đã hết hiệu lực. Vui lòng đăng nhập lại.',
  },
  [HttpStatus.FORBIDDEN]: {
    code: 'E-SYS-403',
    message: 'Bạn không có quyền thực hiện chức năng này.',
  },
  [HttpStatus.NOT_FOUND]: {
    code: 'E-SYS-404',
    message: 'Không tìm thấy nội dung yêu cầu.',
  },
  [HttpStatus.CONFLICT]: {
    code: 'E-SYS-409',
    message: 'Trạng thái hiện tại của dữ liệu không cho phép thực hiện thao tác này.',
  },
  [HttpStatus.INTERNAL_SERVER_ERROR]: {
    code: 'E-SYS-500',
    message: 'Hệ thống đang gặp sự cố. Vui lòng thử lại sau.',
  },
};
