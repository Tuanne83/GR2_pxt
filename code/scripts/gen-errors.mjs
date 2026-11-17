#!/usr/bin/env node
/*
 * gen-errors.mjs — Sinh danh mục mã lỗi cho backend và frontend từ tài liệu đặc tả.
 *
 * VÌ SAO CẦN: 50 mã lỗi kèm câu thông báo tiếng Việt nguyên văn sống trong
 * docs/{feature}/srs/fc/FC.*.md. Hai bên backend và frontend do hai agent khác nhau viết;
 * nếu mỗi bên tự gõ lại câu chữ thì sẽ lệch dần mà trình biên dịch không bắt được.
 * Script này đọc thẳng tài liệu rồi sinh ra cùng một danh mục cho cả hai bên.
 *
 * Chạy: node code/scripts/gen-errors.mjs      (từ thư mục gốc GR2)
 *
 * Mẫu nhận dạng trong tài liệu:  `E-AU-01`: *"Câu thông báo..."
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DOCS = path.join(ROOT, 'docs');
const OUT = [
  path.join(ROOT, 'code/be/core-service/src/common/errors.ts'),
  path.join(ROOT, 'code/fe/src/api/errors.ts'),
];

const MODULE_OF = {
  AU: { module: 'AUTH', feature: 'project-overview' },
  LM: { module: 'LMSC', feature: 'project-overview' },
  QG: { module: 'QLTN', feature: 'ai-quiz-generation' },
  EG: { module: 'CBTL', feature: 'ai-essay-grading' },
  LP: { module: 'LTHT', feature: 'ai-learning-path' },
  TR: { module: 'TGAR', feature: 'ai-tutor-rag' },
};

function walk(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (e.name.endsWith('.md')) out.push(p);
  }
  return out;
}

// Gom mã lỗi: mã -> { message, sources[] }
const found = new Map();
const declared = new Set();

for (const file of walk(DOCS)) {
  const txt = fs.readFileSync(file, 'utf8');
  const rel = path.relative(ROOT, file);

  for (const m of txt.matchAll(/`(E-[A-Z]{2}-\d{2})`/g)) declared.add(m[1]);

  // Hai cách viết đều gặp trong tài liệu:
  //   `E-AU-01`: *"Thông báo..."    (AUTH, LMSC — có dấu hai chấm)
  //   `E-QG-01` "Thông báo..."      (QLTN — không dấu hai chấm)
  // Dấu nháy phải đứng sát mã, chỉ cho phép xen dấu hai chấm, dấu sao, khoảng trắng.
  for (const m of txt.matchAll(/`(E-[A-Z]{2}-\d{2})`[\s:*]{0,4}"([^"]{10,400})"/g)) {
    const [, code, raw] = m;
    const message = raw.replace(/\s+/g, ' ').trim();
    const prev = found.get(code);
    // Giữ câu DÀI NHẤT — bản đầy đủ thường là bản trong luồng ngoại lệ của FC
    if (!prev || message.length > prev.message.length) {
      found.set(code, { message, sources: [...new Set([...(prev?.sources ?? []), rel])] });
    } else {
      prev.sources = [...new Set([...prev.sources, rel])];
    }
  }
}

const codes = [...found.keys()].sort();
const missing = [...declared].filter((c) => !found.has(c)).sort();

if (codes.length === 0) {
  console.error('❌ Không bóc được mã lỗi nào — kiểm lại mẫu nhận dạng.');
  process.exit(1);
}

const header = `// TỆP SINH TỰ ĐỘNG — KHÔNG SỬA TAY.
// Nguồn: docs/{feature}/srs/fc/FC.*.md
// Sinh lại: node code/scripts/gen-errors.mjs
// Sửa câu thông báo thì sửa trong tài liệu rồi chạy lại script.
`;

const entries = codes
  .map((code) => {
    const { message, sources } = found.get(code);
    const meta = MODULE_OF[code.split('-')[1]] ?? { module: '?', feature: '?' };
    const esc = message.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    return `  '${code}': {\n    module: '${meta.module}',\n    message: '${esc}',\n    source: '${sources[0]}',\n  },`;
  })
  .join('\n');

const body = `${header}
export interface AppErrorEntry {
  /** Phân hệ sở hữu mã lỗi này */
  module: string;
  /** Câu thông báo tiếng Việt, nguyên văn theo đặc tả */
  message: string;
  /** File đặc tả gốc, để tra khi cần sửa */
  source: string;
}

export const APP_ERRORS = {
${entries}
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
`;

for (const out of OUT) {
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, body);
  console.log(`✅ ${path.relative(ROOT, out)}`);
}

console.log(`\nĐã sinh ${codes.length} mã lỗi.`);
const byMod = {};
for (const c of codes) {
  const k = MODULE_OF[c.split('-')[1]]?.module ?? '?';
  byMod[k] = (byMod[k] ?? 0) + 1;
}
console.log(
  Object.entries(byMod)
    .map(([k, v]) => `   ${k}: ${v}`)
    .join('\n'),
);

if (missing.length) {
  console.log(
    `\n⚠️  ${missing.length} mã được nhắc trong tài liệu nhưng KHÔNG tìm thấy câu thông báo nguyên văn:`,
  );
  console.log(`   ${missing.join(', ')}`);
  console.log('   → Bổ sung câu chữ vào FC tương ứng theo mẫu:  `E-XX-NN`: *"Câu thông báo..."');
}
