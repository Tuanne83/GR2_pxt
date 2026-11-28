import { useEffect, useId, useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, GripVertical } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { IconButton } from '@/components/ui/admin-primitives';
import {
  TOPICS_PER_COURSE_MAX,
  TOPIC_CODE_MAX,
  TOPIC_NAME_MAX,
  type Topic,
} from '@/api/topics';
import { errorMessage } from '@/api/errors';
import { extractErrorCode } from '@/lib/errors';
import { cn } from '@/lib/utils';
import editIcon from '@/assets/admin/edit.svg';
import deleteIcon from '@/assets/admin/delete.svg';
import closeIcon from '@/assets/admin/close.svg';
import folderIcon from '@/assets/tutor/folder.svg';

/**
 * Dữ liệu mẫu khớp với `seed.ts` (Mục 6 trong `2026-11-23-fe-can-lam.md`):
 * 4 chương của IT3080, trong đó C09 đang ở trạng thái `hidden` để thử nhánh làm mờ.
 */
export const MOCK_COURSE_TOPICS: Topic[] = [
  {
    id: 'top-1',
    code: 'C01',
    name: 'Tổng quan Kiến trúc Mạng & Mô hình phân tầng OSI / TCP-IP',
    orderNo: 1,
    status: 'active',
    createdByCode: 'GV001',
    referenceCount: 4,
  },
  {
    id: 'top-2',
    code: 'C02',
    name: 'Tầng Ứng dụng: HTTP, DNS, Giao thức truyền thông Socket',
    orderNo: 2,
    status: 'active',
    createdByCode: 'GV001',
    referenceCount: 2,
  },
  {
    id: 'top-3',
    code: 'C03',
    name: 'Tầng Giao vận: Truyền tin cậy, Điều khiển tắc nghẽn TCP & UDP',
    orderNo: 3,
    status: 'active',
    createdByCode: 'GV001',
    referenceCount: 0,
  },
  {
    id: 'top-4',
    code: 'C09',
    name: 'Chuyên đề mở rộng: Định tuyến liên miền BGP & Mạng khả trình SDN',
    orderNo: 4,
    status: 'hidden',
    createdByCode: 'GV001',
    referenceCount: 1,
  },
];

export interface CourseTopicsPanelProps {
  courseCode?: string;
  courseName?: string;
  /** Cờ quyền sửa trả về từ `listTopics()` — không tự suy từ `role` (Mục 2.3) */
  canEdit?: boolean;
  /** Đã đạt trần 50 chương — làm mờ nút + Thêm chương (FC.LMSC.DMC.NL.03) */
  atCapacity?: boolean;
  topics?: Topic[];
  onCreateTopic?: (input: { code: string; name: string }) => Promise<void>;
  onUpdateTopic?: (topicId: string, input: { code?: string; name?: string }) => Promise<void>;
  onHideTopic?: (topicId: string) => Promise<void>;
  onShowTopic?: (topicId: string) => Promise<void>;
  /** Gửi TOÀN BỘ danh sách topicIds theo thứ tự mới sau khi kéo-thả / đổi vị trí */
  onReorderTopics?: (topicIds: string[]) => Promise<void>;
  onDeleteTopic?: (topicId: string) => Promise<void>;
}

/**
 * Khu vực Quản lý Danh mục Chương môn học (FC.LMSC.DMC) trên tab "Tài liệu & Bài giảng" của SCR-03.
 * Tuân thủ WCAG 2.2 AA Dragging Movements: hỗ trợ cả kéo-thả (HTML5 drag & drop) lẫn nút Lên/Xuống đơn trỏ.
 */
export function CourseTopicsPanel({
  courseCode = 'CS101',
  courseName = 'Cấu trúc Dữ liệu & Giải thuật',
  canEdit: canEditProp,
  atCapacity: atCapacityProp,
  topics: topicsProp = MOCK_COURSE_TOPICS,
  onCreateTopic,
  onUpdateTopic,
  onHideTopic,
  onShowTopic,
  onReorderTopics,
  onDeleteTopic,
}: CourseTopicsPanelProps) {
  const baseId = useId();
  const [topics, setTopics] = useState<Topic[]>(topicsProp);
  // Khi chưa nối route (canEditProp === undefined), cho phép bật/tắt thử nghiệm giữa GV001 (canEdit: true) và Chế độ chỉ xem (canEdit: false)
  const [mockCanEdit, setMockCanEdit] = useState(true);
  const canEdit = canEditProp ?? mockCanEdit;
  const atCapacity = atCapacityProp ?? topics.length >= TOPICS_PER_COURSE_MAX;

  const [formOpen, setFormOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<Topic | null>(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [invalid, setInvalid] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Topic | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    setTopics(topicsProp);
  }, [topicsProp]);

  function openCreateForm() {
    if (!canEdit || atCapacity) return;
    setEditingTopic(null);
    setCode('');
    setName('');
    setInvalid(new Set());
    setError(null);
    setFormOpen(true);
  }

  function openEditForm(topic: Topic) {
    if (!canEdit) return;
    setEditingTopic(topic);
    setCode(topic.code);
    setName(topic.name);
    setInvalid(new Set());
    setError(null);
    setFormOpen(true);
  }

  async function handleSubmitForm(e: FormEvent) {
    e.preventDefault();
    if (!canEdit || loading) return;
    setError(null);
    setBannerNotice(null);

    const trimmedCode = code.trim().toUpperCase();
    const trimmedName = name.trim();
    const bad = new Set<string>();
    if (!trimmedCode || trimmedCode.length > TOPIC_CODE_MAX) bad.add('code');
    if (!trimmedName || trimmedName.length > TOPIC_NAME_MAX) bad.add('name');

    // FC.LMSC.DMC.NL.02: Mã chương trùng hoặc ngoài biên (1-10 ký tự, tên 1-150 ký tự) -> E-LM-11
    const duplicate = topics.some(
      (t) => t.id !== editingTopic?.id && t.code.toUpperCase() === trimmedCode,
    );
    if (duplicate) bad.add('code');

    if (bad.size > 0) {
      setInvalid(bad);
      setError(errorMessage('E-LM-11'));
      return;
    }

    setInvalid(new Set());
    setLoading(true);
    try {
      if (editingTopic) {
        if (onUpdateTopic) {
          await onUpdateTopic(editingTopic.id, { code: trimmedCode, name: trimmedName });
        } else {
          setTopics((prev) =>
            prev.map((t) =>
              t.id === editingTopic.id ? { ...t, code: trimmedCode, name: trimmedName } : t,
            ),
          );
        }
      } else {
        if (onCreateTopic) {
          await onCreateTopic({ code: trimmedCode, name: trimmedName });
        } else {
          const nextOrder = topics.length + 1;
          const created: Topic = {
            id: typeof crypto?.randomUUID === 'function' ? crypto.randomUUID() : `top-${Date.now()}`,
            code: trimmedCode,
            name: trimmedName,
            orderNo: nextOrder,
            status: 'active',
            createdByCode: 'GV001',
            referenceCount: 0,
          };
          setTopics((prev) => [...prev, created]);
        }
        setBannerNotice(`Đã thêm chương ${trimmedCode} vào danh mục môn ${courseCode}.`);
      }
      setFormOpen(false);
      setEditingTopic(null);
    } catch (err) {
      const errCode = extractErrorCode(err);
      setError(errorMessage(errCode ?? 'E-LM-11'));
    } finally {
      setLoading(false);
    }
  }

  async function applyNewOrder(nextList: Topic[]) {
    const previousTopics = topics;
    const normalized = nextList.map((t, idx) => ({ ...t, orderNo: idx + 1 }));
    setTopics(normalized);
    if (onReorderTopics) {
      try {
        // Bắt buộc gửi TOÀN BỘ danh sách topicIds theo thứ tự mới (Mục 2.3)
        await onReorderTopics(normalized.map((t) => t.id));
      } catch (err) {
        // Hoàn tác về thứ tự trước đó nếu máy chủ từ chối
        setTopics(previousTopics);
        setError(errorMessage(extractErrorCode(err) ?? 'E-SYS-500'));
      }
    }
  }

  function handleMoveStep(index: number, delta: -1 | 1) {
    if (!canEdit) return;
    const targetIndex = index + delta;
    if (targetIndex < 0 || targetIndex >= topics.length) return;
    const copy = [...topics];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIndex, 0, moved);
    void applyNewOrder(copy);
  }

  function handleDropOn(targetId: string) {
    if (!canEdit || !draggedId || draggedId === targetId) return;
    const fromIdx = topics.findIndex((t) => t.id === draggedId);
    const toIdx = topics.findIndex((t) => t.id === targetId);
    if (fromIdx < 0 || toIdx < 0) return;
    const copy = [...topics];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    setDraggedId(null);
    void applyNewOrder(copy);
  }

  async function handleToggleVisibility(topic: Topic) {
    if (!canEdit) return;
    setError(null);
    const nextStatus = topic.status === 'hidden' ? 'active' : 'hidden';
    try {
      if (topic.status === 'hidden' && onShowTopic) {
        await onShowTopic(topic.id);
        return;
      }
      if (topic.status === 'active' && onHideTopic) {
        await onHideTopic(topic.id);
        return;
      }
      setTopics((prev) => prev.map((t) => (t.id === topic.id ? { ...t, status: nextStatus } : t)));
    } catch (err) {
      setError(errorMessage(extractErrorCode(err) ?? 'E-LM-12'));
    }
  }

  function requestDelete(topic: Topic) {
    if (!canEdit) return;
    setError(null);
    // FC.LMSC.DMC.NL.04: Chương đã có tham chiếu không xóa được -> E-LM-03
    if (topic.referenceCount > 0) {
      setError(errorMessage('E-LM-03'));
      return;
    }
    setDeleteTarget(topic);
  }

  async function confirmDeleteTopic() {
    if (!deleteTarget || deleteLoading) return;
    setDeleteLoading(true);
    try {
      if (onDeleteTopic) {
        await onDeleteTopic(deleteTarget.id);
      } else {
        const remaining = topics
          .filter((t) => t.id !== deleteTarget.id)
          .map((t, idx) => ({ ...t, orderNo: idx + 1 }));
        setTopics(remaining);
      }
      setDeleteTarget(null);
    } catch (err) {
      setError(errorMessage(extractErrorCode(err) ?? 'E-LM-03'));
    } finally {
      setDeleteLoading(false);
    }
  }

  return (
    <section
      aria-label="Danh mục chương của môn học"
      className="flex min-w-0 flex-1 flex-col gap-4 rounded-lg border border-hust-subtle bg-white p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)]"
    >
      {/* Header khu vực Danh mục chương (FC.LMSC.DMC) */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-hust-subtle pb-4">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-md border border-hust-subtle bg-hust-support">
            <img src={folderIcon} alt="" className="size-4" />
          </span>
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold leading-5 text-hust-ink">
                Danh mục chương môn học ({courseCode} — {courseName})
              </h2>
              <span className="rounded bg-hust-support px-2 py-0.5 text-[11px] font-semibold tabular-nums text-hust-secondary">
                {topics.length}/{TOPICS_PER_COURSE_MAX} chương
              </span>
            </div>
            <p className="text-xs leading-4 text-hust-secondary">
              Danh mục chương gắn với Môn học gốc và dùng chung cho mọi lớp học phần, ngân hàng câu hỏi, lộ trình học
              tập và Trợ giảng RAG.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {canEditProp === undefined && (
            <button
              type="button"
              onClick={() => {
                setMockCanEdit((v) => !v);
                setFormOpen(false);
              }}
              className="flex h-8 items-center rounded-md border border-hust-subtle bg-hust-page px-2.5 text-[11px] font-medium text-hust-secondary hover:bg-hust-support hover:text-hust-ink"
            >
              Chế độ thử: {canEdit ? 'Giảng viên dạy lớp đang mở (canEdit: true)' : 'Chỉ xem (canEdit: false)'}
            </button>
          )}

          {canEdit && (
            <button
              type="button"
              disabled={atCapacity}
              onClick={openCreateForm}
              title={
                atCapacity
                  ? 'Môn học đã đạt tối đa 50 chương. Vui lòng gộp hoặc xóa chương không dùng.'
                  : 'Thêm chương mới vào cuối danh mục (FC.LMSC.DMC.02)'
              }
              className="flex h-9 items-center justify-center rounded-md bg-hust-action px-3.5 text-xs font-semibold leading-4 text-white outline-none hover:opacity-90 focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.25)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              + Thêm chương
            </button>
          )}
        </div>
      </div>

      {/* Nhãn chế độ chỉ xem khi canEdit === false (FC.LMSC.DMC.06 / NL.01) */}
      {!canEdit && (
        <div
          role="status"
          className="flex items-center justify-between rounded-md border border-hust-subtle bg-hust-page px-4 py-2.5 text-xs leading-4 text-hust-secondary"
        >
          <span>Bạn đang xem danh mục chương ở chế độ chỉ xem.</span>
          <span className="text-[11px] text-hust-placeholder">
            Chỉ giảng viên đang phụ trách lớp đang hoạt động của môn mới có quyền chỉnh sửa.
          </span>
        </div>
      )}

      {/* Cảnh báo đạt trần 50 chương (FC.LMSC.DMC.NL.03) */}
      {canEdit && atCapacity && (
        <div
          role="alert"
          className="rounded-md border border-hust-warningborder bg-hust-warningbg px-4 py-2.5 text-xs leading-4 text-hust-warningtext"
        >
          Môn học đã đạt tối đa 50 chương. Vui lòng gộp hoặc xóa chương không dùng.
        </div>
      )}

      {bannerNotice && (
        <div
          role="status"
          className="rounded-md border border-hust-successborder bg-hust-successbg px-4 py-2.5 text-xs font-medium leading-4 text-hust-success"
        >
          {bannerNotice}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-md border border-hust-errorborder bg-hust-errorbg px-4 py-2.5 text-xs leading-4 text-hust-error"
        >
          {error}
        </div>
      )}

      {/* Biểu mẫu Thêm / Sửa chương inline (FC.LMSC.DMC.03..04) */}
      {canEdit && formOpen && (
        <form
          onSubmit={handleSubmitForm}
          noValidate
          className="flex flex-col gap-3 rounded-lg border border-hust-line bg-hust-page p-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wide text-hust-ink">
              {editingTopic ? `Chỉnh sửa chương ${editingTopic.code}` : 'Thêm chương mới vào cuối danh mục'}
            </h3>
            <span className="text-[11px] text-hust-placeholder">
              Mã tối đa {TOPIC_CODE_MAX} ký tự (tự viết HOA) • Tên 1–{TOPIC_NAME_MAX} ký tự
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-[160px_1fr_auto]">
            <div className="flex flex-col gap-1">
              <label htmlFor={`${baseId}-code`} className="text-xs font-semibold text-hust-ink">
                Mã chương *
              </label>
              <input
                id={`${baseId}-code`}
                value={code}
                maxLength={TOPIC_CODE_MAX}
                disabled={loading}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="VD: C4"
                aria-invalid={invalid.has('code') || undefined}
                className={cn(
                  'h-9 rounded-md border bg-white px-3 font-mono text-xs text-hust-ink outline-none placeholder:font-sans placeholder:text-hust-placeholder',
                  invalid.has('code') ? 'border-hust-error' : 'border-hust-line focus:border-hust-action',
                )}
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor={`${baseId}-name`} className="text-xs font-semibold text-hust-ink">
                Tên chương / chủ đề *
              </label>
              <input
                id={`${baseId}-name`}
                value={name}
                maxLength={TOPIC_NAME_MAX}
                disabled={loading}
                onChange={(e) => setName(e.target.value)}
                placeholder="VD: Cây AVL và phép xoay"
                aria-invalid={invalid.has('name') || undefined}
                className={cn(
                  'h-9 rounded-md border bg-white px-3 text-xs text-hust-ink outline-none placeholder:text-hust-placeholder',
                  invalid.has('name') ? 'border-hust-error' : 'border-hust-line focus:border-hust-action',
                )}
              />
            </div>

            <div className="flex items-end gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  setFormOpen(false);
                  setEditingTopic(null);
                  setError(null);
                }}
                className="flex h-9 items-center rounded-md border border-hust-subtle bg-white px-3 text-xs font-medium text-hust-secondary hover:bg-hust-support"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex h-9 items-center rounded-md bg-hust-action px-4 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
              >
                {editingTopic ? 'Lưu cập nhật' : 'Lưu chương'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Bảng danh sách chương kéo-thả (FC.LMSC.DMC.01) */}
      <div className="overflow-x-auto rounded-lg border border-hust-subtle">
        <div role="table" aria-label="Danh sách chương môn học" className="min-w-[820px]">
          <div role="rowgroup">
            <div
              role="row"
              className="flex h-10 items-center border-b border-hust-subtle bg-hust-page px-4 text-[11px] font-semibold leading-4 text-hust-placeholder"
            >
              <div role="columnheader" className="w-[84px] shrink-0">
                THỨ TỰ
              </div>
              <div role="columnheader" className="w-[120px] shrink-0">
                MÃ CHƯƠNG
              </div>
              <div role="columnheader" className="min-w-0 flex-1">
                TÊN CHƯƠNG / CHỦ ĐỀ
              </div>
              <div role="columnheader" className="w-[210px] shrink-0">
                DỮ LIỆU ĐANG GẮN
              </div>
              <div role="columnheader" className="w-[130px] shrink-0">
                TRẠNG THÁI
              </div>
              {canEdit && (
                <div role="columnheader" className="w-[190px] shrink-0 text-right">
                  THAO TÁC
                </div>
              )}
            </div>
          </div>

          <div role="rowgroup">
            {topics.map((topic, index) => {
              const isHidden = topic.status === 'hidden';
              const hasReferences = topic.referenceCount > 0;
              return (
                <div
                  key={topic.id}
                  role="row"
                  draggable={canEdit}
                  onDragStart={() => setDraggedId(topic.id)}
                  onDragOver={(e) => {
                    if (canEdit) e.preventDefault();
                  }}
                  onDrop={() => handleDropOn(topic.id)}
                  onDragEnd={() => setDraggedId(null)}
                  className={cn(
                    'flex h-14 items-center border-b border-hust-subtle px-4 transition-colors last:border-b-0',
                    isHidden ? 'bg-hust-page/80 opacity-60' : 'bg-white hover:bg-hust-page/40',
                    draggedId === topic.id && 'ring-2 ring-inset ring-hust-action',
                  )}
                >
                  {/* Cột 1: Thứ tự + Tay nắm kéo-thả */}
                  <div role="cell" className="flex w-[84px] shrink-0 items-center gap-1.5">
                    {canEdit && (
                      <span
                        title="Kéo-thả để đổi thứ tự chương (FC.LMSC.DMC.TD.02)"
                        className="cursor-grab text-hust-placeholder hover:text-hust-ink active:cursor-grabbing"
                      >
                        <GripVertical className="size-4" />
                      </span>
                    )}
                    <span className="font-mono text-xs font-semibold tabular-nums text-hust-secondary">
                      #{topic.orderNo}
                    </span>
                  </div>

                  {/* Cột 2: Mã chương */}
                  <div role="cell" className="w-[120px] shrink-0">
                    <span className="rounded bg-hust-support px-2 py-0.5 font-mono text-xs font-bold text-hust-ink">
                      {topic.code}
                    </span>
                  </div>

                  {/* Cột 3: Tên chương */}
                  <div role="cell" className="min-w-0 flex-1 pr-4">
                    <p
                      className={cn(
                        'truncate text-[13px] leading-5',
                        isHidden ? 'font-normal italic text-hust-secondary' : 'font-semibold text-hust-ink',
                      )}
                    >
                      {topic.name}
                    </p>
                  </div>

                  {/* Cột 4: Số câu hỏi / lộ trình / tài liệu đang gắn */}
                  <div role="cell" className="w-[210px] shrink-0 text-xs tabular-nums text-hust-secondary">
                    {hasReferences ? `${topic.referenceCount} học liệu / câu hỏi` : 'Chưa có dữ liệu gắn'}
                  </div>

                  {/* Cột 5: Trạng thái (Đang dùng / Đã ẩn) */}
                  <div role="cell" className="w-[130px] shrink-0">
                    {isHidden ? (
                      <span className="inline-flex items-center rounded-full border border-hust-subtle bg-hust-support px-2.5 py-0.5 text-[11px] font-medium text-hust-placeholder">
                        Đã ẩn
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full border border-hust-successborder bg-hust-successbg px-2.5 py-0.5 text-[11px] font-semibold text-hust-success">
                        Đang dùng
                      </span>
                    )}
                  </div>

                  {/* Cột 6: Nhóm nút thao tác (chỉ hiện khi canEdit === true) */}
                  {canEdit && (
                    <div role="cell" className="flex w-[190px] shrink-0 items-center justify-end gap-1.5">
                      <IconButton
                        title="Chuyển chương lên trên (thay thế kéo-thả chuẩn WCAG 2.2)"
                        disabled={index === 0}
                        onClick={() => handleMoveStep(index, -1)}
                      >
                        <ArrowUp className="size-3.5" />
                      </IconButton>
                      <IconButton
                        title="Chuyển chương xuống dưới (thay thế kéo-thả chuẩn WCAG 2.2)"
                        disabled={index === topics.length - 1}
                        onClick={() => handleMoveStep(index, 1)}
                      >
                        <ArrowDown className="size-3.5" />
                      </IconButton>
                      <IconButton
                        title="Sửa mã hoặc tên chương (FC.LMSC.DMC.TD.01)"
                        icon={editIcon}
                        onClick={() => openEditForm(topic)}
                      />
                      <IconButton
                        title={
                          isHidden
                            ? 'Hiện lại chương này để dùng cho dữ liệu mới (FC.LMSC.DMC.TD.03)'
                            : 'Ẩn chương này khỏi danh sách chọn mới (FC.LMSC.DMC.TD.03)'
                        }
                        onClick={() => void handleToggleVisibility(topic)}
                      >
                        {isHidden ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                      </IconButton>
                      <IconButton
                        title={
                          hasReferences
                            ? `Chương đã có ${topic.referenceCount} dữ liệu tham chiếu nên không thể xóa (E-LM-03) — vui lòng dùng nút Ẩn`
                            : 'Xóa chương chưa được sử dụng (FC.LMSC.DMC.TD.04)'
                        }
                        icon={deleteIcon}
                        disabled={hasReferences}
                        tone="danger"
                        onClick={() => requestDelete(topic)}
                      />
                    </div>
                  )}
                </div>
              );
            })}

            {topics.length === 0 && (
              <div className="px-4 py-10 text-center text-xs text-hust-placeholder">
                Môn học chưa có chương nào trong danh mục.
              </div>
            )}
          </div>
        </div>
      </div>

      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent
          hideClose
          aria-describedby={`${baseId}-delete-desc`}
          className="w-[440px] max-w-[95vw] gap-0 overflow-hidden rounded-xl border border-hust-subtle bg-white p-0 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.25)]"
        >
          <div className="flex h-14 items-center justify-between border-b border-hust-subtle bg-[#fcfcfb] px-6">
            <div className="flex flex-col gap-0.5">
              <DialogTitle className="text-base font-bold leading-5 text-hust-ink">
                Xác nhận xóa chương môn học
              </DialogTitle>
              <DialogDescription id={`${baseId}-delete-desc`} className="text-xs leading-4 text-hust-secondary">
                {courseCode} — {courseName}
              </DialogDescription>
            </div>
            <button
              type="button"
              aria-label="Đóng hộp thoại"
              disabled={deleteLoading}
              onClick={() => setDeleteTarget(null)}
              className="flex size-7 items-center justify-center rounded-md outline-none hover:bg-hust-support"
            >
              <img src={closeIcon} alt="" className="size-3.5" />
            </button>
          </div>

          <div className="flex flex-col gap-4 px-6 py-5">
            <div className="rounded-lg border border-hust-errorborder bg-hust-errorbg/30 p-3.5 text-xs leading-5 text-hust-secondary">
              Bạn có chắc chắn muốn xóa chương{' '}
              <strong className="font-semibold text-hust-ink">
                {deleteTarget?.code} — {deleteTarget?.name}
              </strong>{' '}
              không? Sau khi xóa, thông tin chương sẽ bị xóa khỏi danh mục đề cương.
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-hust-subtle pt-3.5">
              <button
                type="button"
                disabled={deleteLoading}
                onClick={() => setDeleteTarget(null)}
                className="flex h-9 items-center justify-center rounded-md border border-hust-subtle bg-white px-3.5 text-xs font-medium text-hust-secondary hover:bg-hust-support"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={deleteLoading}
                onClick={() => void confirmDeleteTopic()}
                className="flex h-9 items-center justify-center rounded-md bg-hust-error px-4 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
              >
                {deleteLoading ? 'Đang xóa...' : 'Xác nhận xóa chương'}
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
