/*
 * Dựng tệp mẫu cho bộ thử FC.LMSC.TLH.
 *
 * VÌ SAO CẦN: nhánh `NL.04` (PDF bản quét thuần ảnh) chỉ kiểm được khi có một
 * tệp PDF THẬT không mang lớp văn bản số. Không thể dùng tệp PDF có chữ rồi
 * "giả vờ" nó là bản quét — phép nhận biết đọc chính nội dung tệp.
 *
 * Hai tệp sinh ra đều là PDF hợp lệ, viết thủ công ở dạng PDF không nén để
 * không cần thêm thư viện nào:
 *   - co-chu.pdf    : 2 trang, mỗi trang một đoạn văn bản dài -> CÓ lớp văn bản
 *   - ban-quet.pdf  : 1 trang, chỉ có một hình chữ nhật tô đen -> KHÔNG có chữ
 *
 * Chạy: node test/make-fixtures.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = join(dirname(fileURLToPath(import.meta.url)), 'fixtures');
mkdirSync(DIR, { recursive: true });

/**
 * Dựng một tệp PDF từ danh sách nội dung trang.
 *
 * Bảng `xref` của PDF ghi vị trí byte TUYỆT ĐỐI của từng đối tượng, nên phải
 * dựng thân tệp trước rồi mới tính được bảng — đó là lý do hàm này cộng dồn
 * `offsets` trong lúc ghép chuỗi thay vì ghép sẵn.
 */
function buildPdf(pageStreams) {
  const pageCount = pageStreams.length;
  // Đối tượng 1 = Catalog, 2 = Pages, 3 = Font.
  // Mỗi trang chiếm 2 đối tượng: Page và luồng nội dung của nó.
  const firstPageObj = 4;
  const pageIds = pageStreams.map((_, i) => firstPageObj + i * 2);

  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageCount} >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];

  for (const [i, stream] of pageStreams.entries()) {
    const contentId = pageIds[i] + 1;
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] ` +
        `/Resources << /Font << /F1 3 0 R >> >> /Contents ${contentId} 0 R >>`,
    );
    objects.push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
  }

  let body = '%PDF-1.4\n';
  const offsets = [];
  for (const [i, obj] of objects.entries()) {
    offsets.push(body.length);
    body += `${i + 1} 0 obj\n${obj}\nendobj\n`;
  }

  const xrefStart = body.length;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) {
    xref += `${String(off).padStart(10, '0')} 00000 n \n`;
  }

  return Buffer.from(
    body +
      xref +
      `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`,
    'latin1',
  );
}

/** Một đoạn văn bản đủ dài để vượt ngưỡng 100 ký tự của phép nhận biết lớp văn bản. */
function textPage(lines) {
  const body = lines
    .map((line, i) => `BT /F1 12 Tf 60 ${780 - i * 20} Td (${line}) Tj ET`)
    .join('\n');
  return body;
}

writeFileSync(
  join(DIR, 'co-chu.pdf'),
  buildPdf([
    textPage([
      'Chuong 1: Tong quan ve mang may tinh',
      'Mang may tinh la tap hop cac thiet bi duoc ket noi voi nhau',
      'de trao doi du lieu thong qua moi truong truyen dan chung.',
      'Mo hinh OSI gom bay tang, moi tang co nhiem vu rieng biet.',
      'Tang vat ly chiu trach nhiem truyen bit tren duong truyen.',
    ]),
    textPage([
      'Chuong 1 (tiep): Cac mo hinh tham chieu',
      'Mo hinh TCP/IP gom bon tang duoc dung rong rai tren Internet.',
      'Giao thuc IP chiu trach nhiem dinh tuyen goi tin qua cac mang.',
      'Giao thuc TCP bao dam du lieu den dung thu tu va khong mat.',
    ]),
  ]),
);

// Bản quét giả lập: chỉ có hình, tuyệt đối không có toán tử văn bản nào.
writeFileSync(
  join(DIR, 'ban-quet.pdf'),
  buildPdf(['0.2 0.2 0.2 rg 60 500 475 280 re f\n0.8 0.8 0.8 rg 60 300 475 150 re f']),
);

writeFileSync(
  join(DIR, 'ghi-chu.txt'),
  'Ghi chu buoi hoc: on tap tang lien ket du lieu, doc truoc muc 2.3 cua giao trinh.\n',
);

writeFileSync(join(DIR, 'rong.txt'), '');

writeFileSync(join(DIR, 'sai-dinh-dang.zip'), Buffer.from('PK\u0003\u0004 khong phai tai lieu'));

console.log(`Đã dựng tệp mẫu trong ${DIR}`);
