import { useState } from 'react';
import { Download, FileText, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { IconButton } from '@/components/ui/admin-primitives';
import {
  EditMaterialDialog,
  RemoveMaterialDialog,
  ReplaceVersionDialog,
  UploadMaterialDialog,
} from '@/components/course/MaterialDialogs';
import type { Material, MaterialImpact, MaterialList } from '@/api/materials';
import { formatDate } from '@/lib/format';
import { apiErrorMessage } from '@/lib/errors';
import { cn } from '@/lib/utils';

/** Tab *Tài liệu học phần* của SCR-03 (FC.LMSC.TLH) — danh sách nhóm theo chương */

export interface MaterialsPanelProps {
  list: MaterialList;
  onUpload: (input: { file: File; title: string; topicId?: string }) => Promise<void>;
  onUpdate: (id: string, input: { title?: string; topicId?: string }) => Promise<void>;
  onReplace: (id: string, file: File) => Promise<void>;
  onLoadImpact: (id: string) => Promise<MaterialImpact>;
  onRemove: (id: string) => Promise<void>;
  onDownload: (m: Material) => Promise<void>;
}

const TYPE_STYLE: Record<Material['fileType'], string> = {
  pdf: 'bg-hust-errorbg text-hust-error',
  docx: 'bg-hust-infobg text-hust-info',
  txt: 'bg-hust-support text-hust-secondary',
};

function Tag({ tone, children }: { tone: 'warn' | 'neutral' | 'info'; children: string }) {
  return (
    <span
      className={cn(
        'flex h-5 items-center rounded border px-1.5 text-[11px] font-medium leading-4',
        tone === 'warn' && 'border-hust-amberborder bg-hust-amberbg text-hust-warning',
        tone === 'info' && 'border-hust-infoborder bg-hust-infobg text-hust-info',
        tone === 'neutral' && 'border-hust-line bg-white text-hust-secondary',
      )}
    >
      {children}
    </span>
  );
}

export function MaterialsPanel({
  list,
  onUpload,
  onUpdate,
  onReplace,
  onLoadImpact,
  onRemove,
  onDownload,
}: MaterialsPanelProps) {
  const [uploadOpen, setUploadOpen] = useState(false);
  const [editing, setEditing] = useState<Material | null>(null);
  const [replacing, setReplacing] = useState<Material | null>(null);
  const [removing, setRemoving] = useState<Material | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const { canManage } = list;

  async function download(m: Material) {
    setDownloadError(null);
    setDownloadingId(m.id);
    try {
      await onDownload(m);
    } catch (err) {
      setDownloadError(apiErrorMessage(err));
    } finally {
      setDownloadingId(null);
    }
  }

  return (
    <section aria-label="Kho tài liệu học phần" className="flex flex-1 flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-base font-semibold leading-6 text-hust-ink">Tài liệu học phần</h2>
          <p className="text-xs leading-4 text-hust-secondary">
            {list.totalActive} tài liệu đang dùng • Mỗi tệp tối đa {list.maxFileSizeMb} MB • PDF, Word, Text
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="flex h-9 items-center gap-1.5 rounded-md bg-hust-action px-3.5 text-xs font-medium leading-4 text-white outline-none hover:opacity-90 focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.25)]"
          >
            <Plus className="size-3.5" aria-hidden />
            Tải tài liệu lên
          </button>
        )}
      </div>

      {downloadError && (
        <div
          role="alert"
          className="rounded-md border border-hust-errorborder bg-hust-errorbg px-3 py-2 text-xs leading-4 text-hust-error"
        >
          {downloadError}
        </div>
      )}

      {list.groups.length === 0 ? (
        <div className="rounded-lg border border-hust-subtle bg-white px-6 py-12 text-center text-xs leading-5 text-hust-placeholder">
          Lớp học phần chưa có tài liệu nào.
          {canManage ? ' Bấm “Tải tài liệu lên” để thêm giáo trình, slide hoặc đề cương.' : ''}
        </div>
      ) : (
        list.groups.map((g) => (
          <div
            key={g.topicId ?? 'none'}
            className="overflow-hidden rounded-lg border border-hust-subtle bg-white"
          >
            <div className="flex h-10 items-center gap-2 border-b border-hust-subtle bg-[#fcfcfb] px-5">
              {g.topicCode && (
                <span className="font-mono text-xs font-medium leading-4 text-hust-secondary">{g.topicCode}</span>
              )}
              <h3 className="flex-1 truncate text-[13px] font-semibold leading-5 text-hust-ink">{g.topicName}</h3>
              <span className="text-xs leading-4 text-hust-placeholder">{g.materials.length} tài liệu</span>
            </div>
            <ul>
              {g.materials.map((m) => (
                <li
                  key={m.id}
                  className={cn(
                    'flex items-start gap-3 border-b border-hust-support px-5 py-3 last:border-b-0',
                    m.status !== 'active' && 'opacity-60',
                  )}
                >
                  <span
                    className={cn(
                      'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md text-[10px] font-bold uppercase',
                      TYPE_STYLE[m.fileType],
                    )}
                    aria-hidden
                  >
                    {m.fileType}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[13px] font-medium leading-5 text-hust-ink">{m.title}</p>
                      <Tag tone="neutral">{`v${m.versionNo}`}</Tag>
                      {m.status === 'replaced' && <Tag tone="neutral">Đã thay thế</Tag>}
                      {m.status === 'removed' && <Tag tone="neutral">Đã gỡ</Tag>}
                      {!m.hasTextLayer && <Tag tone="warn">Không dùng được cho AI</Tag>}
                      {m.hasTextLayer && m.indexingStatus === 'cho_lap_chi_muc' && (
                        <Tag tone="info">Chờ lập chỉ mục</Tag>
                      )}
                      {m.hasTextLayer && m.indexingStatus === 'khong_ap_dung' && (
                        <Tag tone="neutral">Không lập chỉ mục</Tag>
                      )}
                    </div>
                    <p className="flex flex-wrap items-center gap-x-2 text-xs leading-4 text-hust-secondary">
                      <FileText className="size-3 text-hust-placeholder" aria-hidden />
                      <span className="truncate">{m.fileName}</span>
                      <span aria-hidden>•</span>
                      {m.pageCount !== null && (
                        <>
                          <span>{m.pageCount} trang</span>
                          <span aria-hidden>•</span>
                        </>
                      )}
                      <span>{m.fileSizeMb} MB</span>
                      <span aria-hidden>•</span>
                      <span>
                        {m.uploadedByName} — {formatDate(m.createdAt)}
                      </span>
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <IconButton
                      title={downloadingId === m.id ? 'Đang tải…' : `Tải xuống ${m.fileName}`}
                      disabled={downloadingId === m.id}
                      onClick={() => void download(m)}
                    >
                      <Download className="size-4" aria-hidden />
                    </IconButton>
                    {canManage && m.status === 'active' && (
                      <>
                        <IconButton title="Sửa thông tin" onClick={() => setEditing(m)}>
                          <Pencil className="size-4" aria-hidden />
                        </IconButton>
                        <IconButton title="Thay phiên bản mới" onClick={() => setReplacing(m)}>
                          <RefreshCw className="size-4" aria-hidden />
                        </IconButton>
                        <IconButton title="Gỡ tài liệu" tone="danger" onClick={() => setRemoving(m)}>
                          <Trash2 className="size-4" aria-hidden />
                        </IconButton>
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))
      )}

      <UploadMaterialDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        maxFileSizeMb={list.maxFileSizeMb}
        topicChoices={list.topicChoices}
        onSubmit={onUpload}
      />
      <EditMaterialDialog
        material={editing}
        onOpenChange={(o) => !o && setEditing(null)}
        topicChoices={list.topicChoices}
        onSubmit={onUpdate}
      />
      <ReplaceVersionDialog
        material={replacing}
        onOpenChange={(o) => !o && setReplacing(null)}
        maxFileSizeMb={list.maxFileSizeMb}
        onSubmit={onReplace}
      />
      <RemoveMaterialDialog
        material={removing}
        onOpenChange={(o) => !o && setRemoving(null)}
        onLoadImpact={onLoadImpact}
        onConfirm={onRemove}
      />
    </section>
  );
}
