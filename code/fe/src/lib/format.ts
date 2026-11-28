/** Chuẩn hóa chuỗi tiếng Việt (bỏ dấu + chuyển đ/Đ -> d) phục vụ tìm kiếm không phân biệt dấu */
export function normalizeVi(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase();
}

/** Trích chữ cái đầu cho avatar một cách an toàn trước khoảng trắng thừa */
export function getInitials(name: string, mode: 'first2' | 'last2' | 'last1' = 'last2'): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (mode === 'last1') return words[words.length - 1][0].toUpperCase();
  if (mode === 'first2') return words.slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return words.slice(-2).map((w) => w[0]).join('').toUpperCase();
}

/** `2026-11-26T03:30:00Z` → `26/11/2026 10:30` theo giờ máy người xem. */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatDate(iso: string | null | undefined): string {
  return formatDateTime(iso).split(' ')[0];
}
