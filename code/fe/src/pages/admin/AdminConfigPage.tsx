import { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { AdminTopNav } from '@/components/admin/AdminTopNav';
import { Metric } from '@/components/ui/admin-primitives';
import type {
  AiFlag,
  FlagScopeClass,
  NodeStatus,
  Quota,
  QuotaKey,
  SaveConfigInput,
  ScopeMode,
  SystemConfig,
  SystemHealth,
  UpdateFlagInput,
} from '@/api/config';
import type { AiFlagKey } from '@/api/workspace';
import { ApiError } from '@/api/client';
import { errorMessage } from '@/api/errors';
import { apiErrorMessage } from '@/lib/errors';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';

/**
 * SCR-AD-03 — Cấu hình công tắc AI, hạn mức và giám sát (FC.LMSC.CHH).
 *
 * Mọi ô người dùng sửa được gom vào MỘT lần `onSave` (BR.CHH.03): ô nào sai biên
 * thì cả lượt bị từ chối và cấu hình đang chạy giữ nguyên.
 */

export interface AdminConfigPageProps {
  config: SystemConfig;
  /** Lớp được phép chọn làm lớp thử nghiệm khi phạm vi là `CUSTOM` */
  classOptions: FlagScopeClass[];
  adminName?: string;
  onSave: (input: SaveConfigInput) => Promise<{ message: string; changedKeys: string[] }>;
  onProbe: () => Promise<SystemHealth>;
}

interface FlagDraft {
  enabled: boolean;
  scopeMode: ScopeMode;
  classes: FlagScopeClass[];
}

const NODE_STYLE: Record<NodeStatus, { dot: string; label: string; text: string }> = {
  up: { dot: 'bg-hust-success', label: 'Hoạt động', text: 'text-hust-success' },
  degraded: { dot: 'bg-[#d97706]', label: 'Suy giảm', text: 'text-hust-warning' },
  down: { dot: 'bg-hust-error', label: 'Mất kết nối', text: 'text-hust-error' },
};

const dash = (n: number | null, suffix = '') => (n === null ? '—' : `${n.toLocaleString('vi-VN')}${suffix}`);

function toFlagDraft(f: AiFlag): FlagDraft {
  return { enabled: f.enabled, scopeMode: f.scopeMode, classes: f.scopeClasses };
}

const sameIds = (a: FlagScopeClass[], b: FlagScopeClass[]) =>
  a.length === b.length && a.every((c) => b.some((d) => d.id === c.id));

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-5 w-9 shrink-0 rounded-full outline-none transition-colors focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.2)]',
        checked ? 'bg-hust-action' : 'bg-hust-line',
      )}
    >
      <span
        aria-hidden
        className={cn(
          'absolute top-0.5 size-4 rounded-full bg-white shadow transition-[left]',
          checked ? 'left-[18px]' : 'left-0.5',
        )}
      />
    </button>
  );
}

function Card({ title, note, children, action }: { title: string; note?: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="flex flex-col overflow-hidden rounded-lg border border-hust-subtle bg-white">
      <div className="flex min-h-12 items-center justify-between gap-3 border-b border-hust-subtle bg-[#fcfcfb] px-5 py-2.5">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-sm font-semibold leading-5 text-hust-ink">{title}</h2>
          {note && <p className="text-[11px] leading-4 text-hust-secondary">{note}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export default function AdminConfigPage({
  config,
  classOptions,
  adminName,
  onSave,
  onProbe,
}: AdminConfigPageProps) {
  const [flags, setFlags] = useState<Record<string, FlagDraft>>({});
  const [quotas, setQuotas] = useState<Record<string, string>>({});
  const [health, setHealth] = useState<SystemHealth>(config.health);
  const [fieldErrors, setFieldErrors] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [probing, setProbing] = useState(false);

  // Mỗi lần máy chủ trả cấu hình mới (nạp lần đầu hoặc sau khi lưu), đặt lại bản nháp.
  useEffect(() => {
    setFlags(Object.fromEntries(config.flags.map((f) => [f.key, toFlagDraft(f)])));
    setQuotas(Object.fromEntries(config.quotas.map((q) => [q.key, String(q.value)])));
    setHealth(config.health);
    setFieldErrors({});
  }, [config]);

  /** Chỉ gom những gì người dùng đã đổi so với cấu hình đang chạy. */
  const diff = useMemo(() => {
    const input: SaveConfigInput = {};
    const flagChanges: UpdateFlagInput[] = [];
    for (const f of config.flags) {
      const d = flags[f.key];
      if (!d) continue;
      if (d.enabled !== f.enabled || d.scopeMode !== f.scopeMode || (d.scopeMode === 'CUSTOM' && !sameIds(d.classes, f.scopeClasses))) {
        flagChanges.push({
          key: f.key,
          enabled: d.enabled,
          scopeMode: d.scopeMode,
          ...(d.scopeMode === 'CUSTOM' ? { scopeClassIds: d.classes.map((c) => c.id) } : {}),
        });
      }
    }
    if (flagChanges.length > 0) input.flags = flagChanges;
    for (const q of config.quotas) {
      const raw = quotas[q.key];
      if (raw !== undefined && raw !== String(q.value)) {
        (input as Record<string, unknown>)[q.key] = raw.trim() === '' ? Number.NaN : Number(raw);
      }
    }
    return input;
  }, [config, flags, quotas]);

  const dirty = Object.keys(diff).length > 0;

  function validateLocally(): Record<string, boolean> {
    const bad: Record<string, boolean> = {};
    for (const q of config.quotas) {
      const v = (diff as Record<string, unknown>)[q.key];
      if (v === undefined) continue;
      if (!Number.isInteger(v) || (v as number) < q.min || (v as number) > q.max) bad[q.key] = true;
    }
    return bad;
  }

  async function save() {
    if (!dirty || saving) return;
    setError(null);
    setSuccess(null);
    const bad = validateLocally();
    if (Object.keys(bad).length > 0) {
      setFieldErrors(bad);
      setError(errorMessage('E-LM-08'));
      return;
    }
    setFieldErrors({});
    setSaving(true);
    try {
      const res = await onSave(diff);
      setSuccess(res.message);
    } catch (err) {
      if (err instanceof ApiError && err.field) setFieldErrors({ [err.field]: true });
      setError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function probe() {
    if (probing) return;
    setProbing(true);
    setError(null);
    try {
      setHealth(await onProbe());
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setProbing(false);
    }
  }

  const patchFlag = (key: string, p: Partial<FlagDraft>) =>
    setFlags((prev) => ({ ...prev, [key]: { ...prev[key], ...p } }));

  return (
    <div className="min-h-screen bg-hust-page font-sans text-hust-ink">
      <AdminTopNav activeSection="Cấu hình AI & Hệ thống" adminName={adminName} />

      <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-4 px-8 pb-12 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-xl font-bold leading-6 tracking-[-0.4px]">Cấu hình AI &amp; Giám sát Hệ thống</h1>
            <p className="text-xs leading-4 text-hust-secondary">
              Bật/tắt phân hệ AI, đặt hạn mức vận hành và theo dõi sức khỏe các dịch vụ.
              {config.updatedAt ? ` Cập nhật lần cuối ${formatDateTime(config.updatedAt)}.` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void probe()}
              disabled={probing}
              className="flex h-9 items-center rounded-md border border-hust-line bg-white px-4 text-xs font-medium leading-4 outline-none hover:bg-hust-support focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.15)] disabled:opacity-50"
            >
              {probing ? 'Đang kiểm tra…' : 'Kiểm tra kết nối'}
            </button>
            <button
              type="button"
              onClick={() => void save()}
              disabled={!dirty || saving}
              className="flex h-9 items-center rounded-md bg-hust-action px-4 text-xs font-semibold leading-4 text-white outline-none hover:opacity-90 focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.25)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {saving ? 'Đang lưu…' : 'Lưu thay đổi cấu hình'}
            </button>
          </div>
        </div>

        {error && (
          <div role="alert" className="rounded-md border border-hust-errorborder bg-hust-errorbg px-4 py-2.5 text-xs leading-5 text-hust-error">
            {error}
          </div>
        )}
        {success && (
          <div role="status" className="rounded-md border border-hust-successborder bg-hust-successbg px-4 py-2.5 text-xs leading-5 text-hust-success">
            {success}
          </div>
        )}

        <section aria-label="Chỉ số tổng quan" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Metric
            label="Nút dịch vụ trực tuyến"
            value={`${health.onlineNodes}/${health.totalNodes} Online`}
            note={health.onlineNodes === health.totalNodes ? 'Mọi dịch vụ đang hoạt động' : `${health.totalNodes - health.onlineNodes} nút cần kiểm tra`}
            tone={health.onlineNodes === health.totalNodes ? 'success' : 'warning'}
          />
          {/* Ghi "trung bình", KHÔNG ghi P95: hệ thống chưa thu chuỗi số đo để tính phân vị. */}
          <Metric label="Độ trễ trung bình" value={dash(health.avgLatencyMs, ' ms')} note="Của lần thăm dò hiện tại" />
          <Metric label="Hàng đợi RabbitMQ" value={dash(health.queueDepth)} note={health.queueDepth === null ? 'Chưa đọc được' : 'Việc đang chờ xử lý'} />
          <Metric label="Điểm vector (Qdrant)" value={dash(health.vectorPoints)} note={health.vectorPoints === null ? 'Chưa đọc được' : 'Đoạn tri thức đã lập chỉ mục'} />
        </section>

        <div className="grid items-start gap-4 lg:grid-cols-[1fr_440px]">
          <div className="flex flex-col gap-4">
            <Card title="Công tắc phân hệ AI" note="Trạng thái thật của một lớp còn phụ thuộc phạm vi áp dụng và cờ cấp lớp.">
              <ul>
                {config.flags.map((f) => {
                  const d = flags[f.key];
                  if (!d) return null;
                  const available = classOptions.filter((c) => !d.classes.some((x) => x.id === c.id));
                  return (
                    <li key={f.key} className="flex flex-col gap-3 border-b border-hust-support px-5 py-4 last:border-b-0">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex flex-col gap-0.5">
                          <span className="text-[13px] font-semibold leading-5">{f.displayName}</span>
                          <span className="font-mono text-[11px] leading-4 text-hust-placeholder">{f.key}</span>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span className={cn('text-xs font-medium', d.enabled ? 'text-hust-success' : 'text-hust-placeholder')}>
                            {d.enabled ? 'Đang bật' : 'Đang tắt'}
                          </span>
                          <Switch checked={d.enabled} label={`Bật phân hệ ${f.displayName}`} onChange={(v) => patchFlag(f.key, { enabled: v })} />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <label className="text-xs leading-4 text-hust-secondary" htmlFor={`scope-${f.key}`}>
                          Phạm vi áp dụng
                        </label>
                        <select
                          id={`scope-${f.key}`}
                          value={d.scopeMode}
                          onChange={(e) => patchFlag(f.key, { scopeMode: e.target.value as ScopeMode })}
                          className="h-8 rounded border border-hust-subtle bg-white px-2.5 text-xs leading-4 outline-none focus:border-hust-action"
                        >
                          <option value="ALL">Toàn trường — Tất cả môn học</option>
                          <option value="CUSTOM">Chỉ các lớp thử nghiệm</option>
                        </select>
                      </div>

                      {d.scopeMode === 'CUSTOM' && (
                        <div className="flex flex-wrap items-center gap-2">
                          {d.classes.map((c) => (
                            <span key={c.id} className="flex h-7 items-center gap-1.5 rounded-md border border-hust-line bg-hust-page pl-2.5 pr-1 text-xs leading-4">
                              <span className="font-mono">{c.classCode}</span>
                              <button
                                type="button"
                                aria-label={`Bỏ lớp ${c.classCode} khỏi phạm vi`}
                                onClick={() => patchFlag(f.key, { classes: d.classes.filter((x) => x.id !== c.id) })}
                                className="flex size-5 items-center justify-center rounded text-hust-secondary outline-none hover:bg-hust-subtle hover:text-hust-ink focus-visible:shadow-[0_0_0_2px_rgba(24,24,27,0.2)]"
                              >
                                <X className="size-3" aria-hidden />
                              </button>
                            </span>
                          ))}
                          <select
                            aria-label={`Thêm lớp thử nghiệm cho ${f.displayName}`}
                            value=""
                            disabled={available.length === 0}
                            onChange={(e) => {
                              const c = available.find((x) => x.id === e.target.value);
                              if (c) patchFlag(f.key, { classes: [...d.classes, c] });
                            }}
                            className="h-7 rounded-md border border-dashed border-hust-line bg-white px-2 text-xs leading-4 text-hust-secondary outline-none focus:border-hust-action disabled:opacity-50"
                          >
                            <option value="">+ Thêm lớp thử nghiệm</option>
                            {available.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.classCode} — {c.name}
                              </option>
                            ))}
                          </select>
                          {d.classes.length === 0 && (
                            <span className="text-[11px] leading-4 text-hust-warning">Chưa chọn lớp nào — phân hệ sẽ không áp dụng cho lớp nào.</span>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Card>

            <Card title="Hạn mức vận hành" note="Giá trị lưu thành công có hiệu lực ngay, không cần khởi động lại.">
              <div className="grid gap-4 p-5 sm:grid-cols-2">
                {config.quotas.map((q: Quota) => {
                  const bad = fieldErrors[q.key];
                  return (
                    <div key={q.key} className="flex flex-col gap-1.5">
                      <label htmlFor={`quota-${q.key}`} className="text-xs font-semibold leading-4">
                        {q.displayName}
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          id={`quota-${q.key}`}
                          type="number"
                          inputMode="numeric"
                          min={q.min}
                          max={q.max}
                          step={1}
                          value={quotas[q.key] ?? ''}
                          onChange={(e) => setQuotas((prev) => ({ ...prev, [q.key as QuotaKey]: e.target.value }))}
                          aria-invalid={bad || undefined}
                          className={cn(
                            'h-9 w-full rounded-md border bg-white px-3 text-xs tabular-nums outline-none',
                            bad ? 'border-hust-error' : 'border-hust-line focus:border-hust-action',
                          )}
                        />
                        <span className="shrink-0 text-xs leading-4 text-hust-secondary">{q.unit}</span>
                      </div>
                      <span className={cn('text-[11px] leading-4', bad ? 'text-hust-error' : 'text-hust-placeholder')}>
                        Từ {q.min} đến {q.max} {q.unit} • mặc định {q.default}
                      </span>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>

          <div className="flex flex-col gap-4">
            <Card
              title={`Sức khỏe ${health.totalNodes} nút dịch vụ`}
              note={`Thăm dò lúc ${formatDateTime(health.probedAt)}`}
            >
              <ul>
                {health.nodes.map((n) => {
                  const s = NODE_STYLE[n.status];
                  return (
                    <li key={n.node} className="flex items-start gap-3 border-b border-hust-support px-5 py-2.5 last:border-b-0">
                      <span aria-hidden className={cn('mt-1.5 size-2 shrink-0 rounded-full', s.dot)} />
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-medium leading-5">{n.displayName}</p>
                        {n.detail && <p className="text-[11px] leading-4 text-hust-secondary">{n.detail}</p>}
                      </div>
                      <div className="flex flex-col items-end">
                        <span className={cn('text-xs font-medium leading-4', s.text)}>{s.label}</span>
                        <span className="text-[11px] leading-4 tabular-nums text-hust-placeholder">{dash(n.latencyMs, ' ms')}</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Card>

            <Card title="Nhật ký kiểm toán gần đây">
              {config.recentAudit.length === 0 ? (
                <p className="px-5 py-8 text-center text-xs leading-5 text-hust-placeholder">Chưa có bản ghi kiểm toán nào.</p>
              ) : (
                <ul>
                  {config.recentAudit.map((a) => (
                    <li key={a.id} className="flex flex-col gap-0.5 border-b border-hust-support px-5 py-2.5 last:border-b-0">
                      <span className="font-mono text-xs font-medium leading-4">{a.action}</span>
                      <span className="text-[11px] leading-4 text-hust-secondary">
                        {a.actorName ?? 'Hệ thống'}
                        {a.actorCode ? ` (${a.actorCode})` : ''} • {formatDateTime(a.createdAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}

export type { AiFlagKey };
