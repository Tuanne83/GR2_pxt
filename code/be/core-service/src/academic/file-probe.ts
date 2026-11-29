import { Logger } from '@nestjs/common';
import { material_file_type } from '@prisma/client';

const log = new Logger('FileProbe');

/**
 * Ngưỡng nhận biết tệp PDF có lớp văn bản số — `NL.04`.
 *
 * Bản quét thuần ảnh bóc ra gần như không ký tự nào (chỉ vài rác từ siêu dữ
 * liệu), còn một trang giáo trình thật có hàng nghìn ký tự. Khoảng cách giữa
 * hai loại rất rộng nên một ngưỡng thô là đủ; đặt 100 ký tự không-trắng để một
 * trang bìa chữ to cũng không bị nhận nhầm là bản quét.
 */
const MIN_TEXT_CHARS = 100;

/** Phần mở rộng tệp mà kho nhận — `BR.TLH.02`. */
const EXTENSION_TYPE: Record<string, material_file_type> = {
  pdf: material_file_type.pdf,
  docx: material_file_type.docx,
  txt: material_file_type.txt,
};

export interface ProbeResult {
  fileType: material_file_type;
  /** Rỗng với `.docx` và `.txt` — hai định dạng này không có khái niệm trang cố định. */
  pageCount: number | null;
  hasTextLayer: boolean;
}

export function fileTypeOf(fileName: string): material_file_type | null {
  const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
  return EXTENSION_TYPE[ext] ?? null;
}

/**
 * Sửa lại tên tệp do bộ bóc `multipart/form-data` đọc sai bảng mã.
 *
 * Thư viện bên dưới (`busboy`) đọc tên tệp trong header multipart theo `latin1`,
 * nên `ghi-chú.txt` về tới đây thành `ghi-chÃº.txt` — từng byte UTF-8 bị hiểu
 * thành một ký tự riêng. Tên tệp tiếng Việt là trường hợp thường, không phải
 * ngoại lệ, nên phải sửa ở đường vào chứ không để người dùng tự thấy tên hỏng.
 *
 * Giải mã lại rồi KIỂM: nếu chuỗi vào đã là UTF-8 đúng (thư viện đổi mặc định ở
 * bản sau, hoặc bên gọi khác), việc giải mã lại sinh ký tự thay thế `U+FFFD` —
 * khi đó giữ nguyên chuỗi gốc. Tên thuần ASCII đi qua không đổi.
 *
 * Luôn `normalize('NFC')` ở bước cuối — phát hiện thật 2026-11-28: macOS lưu
 * tên tệp theo dạng tổ hợp NFD (`ư` = `u` + dấu móc rời U+031B), và trình
 * duyệt gửi nguyên dạng đó lên. Giải mã lại bảng mã KHÔNG tự đổi dạng tổ hợp,
 * nên "Chương 1.pdf" tải từ máy Mac bị lưu và hiển thị sai thành "Chuương
 * 1.pdf" ở mọi nơi dùng lại tên tệp (nhãn trích dẫn, tiêu đề "Dựa trên...").
 * NFC là dạng duy nhất hiển thị đúng trên mọi hệ điều hành và font.
 */
export function decodeUploadFileName(raw: string): string {
  const reDecoded = Buffer.from(raw, 'latin1').toString('utf8');
  const fixed = reDecoded.includes('�') ? raw : reDecoded;
  return fixed.normalize('NFC');
}

/**
 * Đọc tệp để lấy số trang và cờ lớp văn bản số — `CB.04`.
 *
 * Hai thông tin này quyết định tệp có dùng được cho AI hay không, nên phải xác
 * định ngay lúc tải lên: `MD.TGAR` chỉ lập chỉ mục PDF có lớp văn bản, và
 * `MD.LTHT` giao đọc theo khoảng trang nên cần biết tệp có bao nhiêu trang.
 *
 * Tệp PDF hỏng KHÔNG bị từ chối: `NL.01` chỉ cho phép từ chối vì sai định dạng
 * hoặc vượt dung lượng. Bóc tách thất bại thì vẫn lưu để sinh viên tải về đọc,
 * chỉ gắn nhãn không dùng được cho AI — giống đúng cách xử lý bản quét ở `NL.04`.
 */
export async function probeFile(buffer: Buffer, fileName: string): Promise<ProbeResult> {
  const fileType = fileTypeOf(fileName);
  if (!fileType) throw new Error(`Phần mở rộng không được phép: ${fileName}`);

  if (fileType === material_file_type.txt) {
    return { fileType, pageCount: null, hasTextLayer: buffer.toString('utf8').trim().length > 0 };
  }

  if (fileType === material_file_type.docx) {
    // Tệp Word luôn là văn bản số. Số trang thì phụ thuộc cách dàn trang của
    // trình đọc nên không có con số đúng duy nhất — để rỗng thay vì đoán.
    return { fileType, pageCount: null, hasTextLayer: true };
  }

  // Nạp muộn: `pdf-parse` kéo theo `pdfjs-dist` khá nặng, không cần có mặt khi
  // dịch vụ chỉ phục vụ các luồng không dính tệp.
  const { PDFParse } = await import('pdf-parse');
  const parser = new PDFParse({ data: buffer });

  try {
    const parsed = await parser.getText();
    const textChars = parsed.text.replace(/\s+/g, '').length;

    return {
      fileType,
      pageCount: parsed.total,
      hasTextLayer: textChars >= MIN_TEXT_CHARS,
    };
  } catch (error) {
    log.warn(
      `Không bóc tách được PDF "${fileName}": ${error instanceof Error ? error.message : error}. ` +
        'Vẫn lưu tệp nhưng đánh dấu không dùng được cho AI.',
    );
    return { fileType, pageCount: null, hasTextLayer: false };
  } finally {
    // Bộ bóc tách giữ tài liệu đã nạp trong bộ nhớ cho tới khi được giải phóng.
    // Không gọi thì mỗi lần tải lên để lại một bản PDF nằm lại trong tiến trình.
    await parser.destroy().catch(() => undefined);
  }
}
