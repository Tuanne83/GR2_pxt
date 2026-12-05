import type {
  EssayAssignmentStatus,
  EssaySubmissionStatus,
  OutcomeCoverageRow,
  RubricCriterionInput,
} from '@/types/essay';
import type { Outcome } from '@/api/outcomes';
import { errorMessage } from '@/api/errors';

/**
 * Nhãn tiếng Việt nguyên văn cho 10 trạng thái bài nộp tự luận
 * (Nguồn duy nhất: `docs/ai-essay-grading/srs/ai-essay-grading-states.md`).
 */
export const ESSAY_SUBMISSION_STATUS_LABEL: Record<EssaySubmissionStatus, string> = {
  not_submitted: 'Chưa nộp',
  no_submission: 'Không nộp bài',
  submitted: 'Đã nộp',
  grading: 'Đang chấm',
  pending_review: 'Chờ giảng viên duyệt',
  grading_error: 'Chấm lỗi',
  approved: 'Đã duyệt',
  published: 'Đã công bố',
  regrading: 'Đang phúc khảo',
  republished: 'Đã công bố lại',
};

export const ESSAY_SUBMISSION_BADGE_STYLE: Record<EssaySubmissionStatus, string> = {
  not_submitted: 'border-hust-subtle bg-hust-page text-hust-secondary',
  no_submission: 'border-stone-300 bg-stone-100 text-stone-600',
  submitted: 'border-hust-infoborder bg-hust-infobg text-hust-info',
  grading: 'border-sky-200 bg-sky-50 text-sky-800',
  pending_review: 'border-amber-300 bg-amber-50 text-amber-900',
  grading_error: 'border-hust-errorborder bg-hust-errorbg text-hust-error',
  approved: 'border-emerald-300 bg-emerald-50 text-emerald-900',
  published: 'border-hust-successborder bg-hust-successbg text-hust-success',
  regrading: 'border-amber-300 bg-amber-50 text-amber-900',
  republished: 'border-red-300 bg-red-50 text-red-800',
};

export const ESSAY_ASSIGNMENT_STATUS_LABEL: Record<EssayAssignmentStatus, string> = {
  draft: 'Bản nháp',
  published: 'Đang mở nhận bài',
  closed: 'Đã đóng cổng nộp',
};

export const ESSAY_ASSIGNMENT_BADGE_STYLE: Record<EssayAssignmentStatus, string> = {
  draft: 'border-stone-300 bg-stone-100 text-stone-700',
  published: 'border-hust-successborder bg-hust-successbg text-hust-success',
  closed: 'border-hust-subtle bg-hust-page text-hust-secondary',
};

/**
 * Đổi chuỗi điểm thập phân sang đơn vị phần trăm điểm (số nguyên) để cộng trừ
 * chính xác tuyệt đối, tránh lỗi dấu phẩy động kiểu `2.5 * 4 !== 10` (`BR-01`).
 */
export function scoreToCents(raw: string | number | null | undefined): number | null {
  if (raw === null || raw === undefined) return null;
  const trimmed = String(raw).trim().replace(',', '.');
  if (!trimmed) return null;
  if (!/^-?\d+(\.\d+)?$/.test(trimmed)) return null;
  const negative = trimmed.startsWith('-');
  const clean = negative ? trimmed.slice(1) : trimmed;
  const [intPart, fracPart = ''] = clean.split('.');
  const fracPadded = (fracPart + '000').slice(0, 3);
  const milli = parseInt(intPart, 10) * 1000 + parseInt(fracPadded, 10);
  const cents = Math.round(milli / 10);
  return negative ? -cents : cents;
}

/** Hiển thị điểm chuẩn 1 chữ số thập phân (hoặc 2 chữ số nếu lẻ 0.05) trên thang 10.0. */
export function formatScoreDisplay(raw: string | number | null | undefined): string {
  const cents = scoreToCents(raw);
  if (cents === null) return '—';
  if (cents % 10 === 0) {
    return (cents / 100).toFixed(1);
  }
  return (cents / 100).toFixed(2);
}

/** Chuẩn hóa chuỗi điểm làm tròn nửa lên 1 chữ số thập phân theo `BR-01` / `BR-05`. */
export function normalizeOneDecimalString(raw: string | number): string | null {
  const cents = scoreToCents(raw);
  if (cents === null) return null;
  const tenths = Math.round(cents / 10);
  return (tenths / 10).toFixed(1);
}

export function formatDateTimeVi(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatTimeHmsVi(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function toDatetimeLocalInput(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export const MAX_ESSAY_PDF_BYTES = 20 * 1024 * 1024; // 20 MB (`BR-03`, `E-EG-04`)

/** Định dạng kích thước tệp (B / KB / MB) hiển thị trên thẻ đính kèm đề bài và bài nộp. */
export function formatFileSize(sizeBytes: number): string {
  if (!Number.isFinite(sizeBytes) || sizeBytes < 0) return '0 B';
  if (sizeBytes < 1024) return `${sizeBytes} B`;
  if (sizeBytes < 1024 * 1024) return `${(sizeBytes / 1024).toFixed(1)} KB`;
  return `${(sizeBytes / (1024 * 1024)).toFixed(2)} MB`;
}

/** Kiểm tra tệp PDF hợp lệ (> 0 B, <= 20 MB, đuôi `.pdf`); sai trả nguyên văn `E-EG-04`. */
export function validateEssayPdfFile(file: File): string | null {
  const isPdfExt = file.name.toLowerCase().endsWith('.pdf');
  const isPdfMime = !file.type || file.type === 'application/pdf';
  if (!isPdfExt || !isPdfMime || file.size <= 0 || file.size > MAX_ESSAY_PDF_BYTES) {
    return errorMessage('E-EG-04');
  }
  return null;
}

/**
 * Tính bảng độ phủ chuẩn đầu ra ngay trên client khi giảng viên đang chỉnh bảng barem
 * (`FC.CBTL.TDB.17`, `AC.16`) và đồng bộ với `coverage` máy chủ trả về.
 */
export function computeOutcomeCoverage(
  criteria: Array<Pick<RubricCriterionInput, 'maxScore' | 'outcomeId'>>,
  outcomes: Outcome[],
): { rows: OutcomeCoverageRow[]; unmappedCount: number; unmappedPoints: string } {
  const activeOutcomes = outcomes.filter((o) => o.status === 'active');
  const map = new Map<string, { cents: number; count: number }>();
  for (const o of activeOutcomes) {
    map.set(o.id, { cents: 0, count: 0 });
  }

  let unmappedCount = 0;
  let unmappedCents = 0;

  for (const c of criteria) {
    const cents = Math.max(0, scoreToCents(c.maxScore) ?? 0);
    if (c.outcomeId && map.has(c.outcomeId)) {
      const entry = map.get(c.outcomeId)!;
      entry.cents += cents;
      entry.count += 1;
    } else {
      unmappedCount += 1;
      unmappedCents += cents;
    }
  }

  const rows: OutcomeCoverageRow[] = activeOutcomes.map((o) => {
    const entry = map.get(o.id) ?? { cents: 0, count: 0 };
    return {
      outcomeId: o.id,
      outcomeCode: o.code,
      points: formatScoreDisplay(entry.cents / 100),
      criterionCount: entry.count,
    };
  });

  return {
    rows,
    unmappedCount,
    unmappedPoints: formatScoreDisplay(unmappedCents / 100),
  };
}
