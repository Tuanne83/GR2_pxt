import { request } from './client';
import type { AiFlagKey } from './workspace';

/**
 * FC.LMSC.CHH — màn `SCR-AD-03`, bảng điều khiển vận hành của Quản trị viên.
 *
 * Một lượt bấm *Lưu thay đổi cấu hình* là **một giao dịch**: ô nào sai biên thì
 * cả lượt bị từ chối và cấu hình đang chạy giữ nguyên (`BR.CHH.03`). Vì vậy gom
 * mọi ô người dùng đã sửa vào MỘT lần gọi `saveSystemConfig`, đừng gọi từng ô —
 * gọi lẻ sẽ lưu được một phần, đúng cái mà quy tắc này cấm.
 */

export type ScopeMode = 'ALL' | 'CUSTOM';

export type QuotaKey =
  | 'QUOTA_RAG_PER_STUDENT_DAY'
  | 'LIMIT_SUBMISSION_MB'
  | 'LIMIT_TEXTBOOK_MB'
  | 'MAX_AI_RETRY';

export interface FlagScopeClass {
  id: string;
  classCode: string;
  name: string;
  semesterCode: string;
}

export interface AiFlag {
  key: AiFlagKey;
  displayName: string;
  /** Cờ toàn trường. Trạng thái THẬT của một lớp còn phụ thuộc phạm vi và cờ cấp lớp. */
  enabled: boolean;
  scopeMode: ScopeMode;
  /** Rỗng khi `scopeMode` là `ALL`. */
  scopeClasses: FlagScopeClass[];
}

export interface Quota {
  key: QuotaKey;
  displayName: string;
  unit: string;
  value: number;
  /** Biên hợp lệ — dùng cho `min`/`max` của ô nhập để chặn sớm ở trình duyệt. */
  min: number;
  max: number;
  default: number;
}

export type NodeStatus = 'up' | 'degraded' | 'down';

export interface ServiceNode {
  node: string;
  displayName: string;
  /** `up` xanh lá · `degraded` vàng cam · `down` đỏ (không phản hồi trong 3 giây). */
  status: NodeStatus;
  latencyMs: number | null;
  detail: string | null;
}

export interface SystemHealth {
  totalNodes: number;
  onlineNodes: number;
  nodes: ServiceNode[];
  /**
   * Trung bình thời gian phản hồi của các nút còn sống TRONG LẦN THĂM DÒ NÀY.
   *
   * Đây KHÔNG phải phân vị P95 — hệ thống chưa thu chuỗi số đo theo thời gian
   * nên không tính được phân vị. Nhãn trên thẻ phải ghi *Độ trễ trung bình*,
   * đừng ghi P95.
   */
  avgLatencyMs: number | null;
  /** `null` nghĩa là KHÔNG ĐỌC ĐƯỢC, khác hẳn `0` — hiện dấu gạch thay vì số 0. */
  queueDepth: number | null;
  vectorPoints: number | null;
  probedAt: string;
}

export interface AuditLogRow {
  id: string;
  action: string;
  targetEntity: string;
  targetId: string | null;
  actorCode: string | null;
  actorName: string | null;
  createdAt: string;
}

export interface SystemConfig {
  flags: AiFlag[];
  quotas: Quota[];
  health: SystemHealth;
  recentAudit: AuditLogRow[];
  updatedAt: string | null;
}

export function getSystemConfig(): Promise<SystemConfig> {
  return request<SystemConfig>('/admin/config');
}

/** Nút *Kiểm tra kết nối* và *Làm mới* — chỉ thăm dò lại, không tải cả trang. */
export function probeSystemHealth(): Promise<SystemHealth> {
  return request<SystemHealth>('/admin/config/health-check', { method: 'POST' });
}

export interface UpdateFlagInput {
  key: AiFlagKey;
  enabled: boolean;
  /** Không gửi thì giữ phạm vi đang lưu. */
  scopeMode?: ScopeMode;
  /**
   * Chỉ có tác dụng khi `scopeMode` là `CUSTOM`. Chuyển về `ALL` thì máy chủ tự
   * xóa danh sách lớp, nên không cần gửi mảng rỗng kèm theo.
   */
  scopeClassIds?: string[];
}

export interface SaveConfigInput extends Partial<Record<QuotaKey, number>> {
  /** Chỉ gửi những công tắc người dùng đã thay đổi. */
  flags?: UpdateFlagInput[];
}

export interface SaveConfigResult {
  message: string;
  /** Khóa thực sự đổi giá trị. Rỗng nghĩa là gửi lên trùng cấu hình đang chạy. */
  changedKeys: string[];
  config: SystemConfig;
}

/**
 * Lưu cả lượt thay đổi.
 *
 * Ô ngoài biên trả `E-LM-08` kèm `field` là khóa ô sai — dùng `field` để bôi đỏ
 * đúng ô đó. Cấu hình lưu thành công có hiệu lực ngay, không cần khởi động lại.
 */
export function saveSystemConfig(input: SaveConfigInput): Promise<SaveConfigResult> {
  return request<SaveConfigResult>('/admin/config', { method: 'PUT', body: input });
}
