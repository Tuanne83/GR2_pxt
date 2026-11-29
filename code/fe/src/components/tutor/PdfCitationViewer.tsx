import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '@/api/client';
import { fetchCitationDocument } from '@/api/tutor';
import pdfIcon from '@/assets/tutor/pdf1.svg';
import pinIcon from '@/assets/tutor/pin.svg';
import type { ChatCitation } from './TutorChatPanel';

export type PdfViewerStatus = 'idle' | 'loading' | 'ready' | 'changed' | 'network_error' | 'forbidden';

export interface PdfCitationViewerProps {
  /** Mã lớp học phần đang mở — nếu truyền vào sẽ tự động tải tệp PDF qua `GET /tutor/classes/:classId/materials/:materialId/view` */
  classId?: string;
  /** Thẻ trích dẫn đang được chọn để đối chiếu (`FC.TGAR.TDP.CB.01`) */
  citation: ChatCitation | null;
  /** Tổng số trang ước tính hoặc thực tế (mặc định hiển thị số trang linh hoạt) */
  totalPages?: number;
  /** Ghi đè trạng thái hiển thị (phục vụ kiểm thử kết xuất SSR hoặc trang demo) */
  initialStatus?: PdfViewerStatus;
  /** Điền sẵn câu hỏi ngữ cảnh vào ô nhập liệu của `TutorChatPanel` (`FC.TGAR.TDP.CB.06`, `CB.07`) */
  onAskAboutPage?: (prefillQuestion: string) => void;
  /** Đóng khung trình xem PDF 2 cột (`FC.TGAR.TDP.TD.03`) */
  onClose: () => void;
  className?: string;
}

const ZOOM_STEPS = [50, 75, 100, 125, 150, 175, 200] as const;

/**
 * `SCR-TR-02` — Khung Trình xem PDF Đối chiếu 2 cột (`FC.TGAR.TDP`).
 *
 * - Desktop (`>= 1024px`): Khung đối chiếu nằm bên phải luồng hội thoại (`45%` chiều rộng, chuẩn Figma `10:438`).
 * - Mobile / Tablet (`< 1024px`): Ngăn kéo trượt toàn màn hình (`Full-screen Slide-over Drawer` — `FC.TGAR.TDP.TD.02`) có nút `← Quay lại cuộc trò chuyện`.
 * - Đáp ứng đầy đủ 3 luồng ngoại lệ:
 *   + `NL.01` (`410 E-TR-06`): Khung dự phòng *"Tài liệu gốc đã thay đổi"* hiển thị nguyên văn `citation.quotedText` đã chụp lúc trả lời (`BR-06`, `BR.TDP.02`), đồng thời khóa nút *Hỏi thêm về trang này*.
 *   + `NL.02` (Lỗi mạng): Hiển thị *"Không thể tải trang tài liệu PDF do kết nối mạng gián đoạn."* kèm đoạn trích lưu trữ và nút *Tải lại trang PDF*.
 *   + `NL.03` (`403`): Chặn truy cập và đóng khung im lặng.
 */
export function PdfCitationViewer({
  classId,
  citation,
  totalPages,
  initialStatus,
  onAskAboutPage,
  onClose,
  className,
}: PdfCitationViewerProps) {
  const [page, setPage] = useState<number>(citation?.pageNumber ?? 1);
  const [zoom, setZoom] = useState<number>(100);
  const [fitWidth, setFitWidth] = useState<boolean>(true);
  const [status, setStatus] = useState<PdfViewerStatus>(
    initialStatus ??
      (citation
        ? !citation.materialId
          ? 'changed'
          : classId
            ? 'loading'
            : 'ready'
        : 'idle'),
  );
  const [blobUrl, setBlobUrl] = useState<string | null>(null);

  // Đồng bộ số trang khi sinh viên bấm sang một thẻ trích dẫn khác (`FC.TGAR.TDP.TD.01`).
  useEffect(() => {
    if (citation?.pageNumber) {
      setPage(citation.pageNumber);
    }
  }, [citation?.materialId, citation?.pageNumber]);

  const loadPdf = useCallback(async () => {
    if (!citation) {
      setStatus('idle');
      return;
    }
    if (initialStatus) {
      setStatus(initialStatus);
      return;
    }
    if (!citation.materialId) {
      // Citation phục hồi không có materialId -> chuyển sang khung dự phòng NL.01 tĩnh, không gọi API view
      setStatus('changed');
      return;
    }
    if (!classId) {
      setStatus('ready');
      return;
    }

    setStatus('loading');
    try {
      const { blob } = await fetchCitationDocument(classId, citation.materialId);
      setBlobUrl((prev) => {
        if (prev && typeof URL?.revokeObjectURL === 'function') URL.revokeObjectURL(prev);
        return typeof URL?.createObjectURL === 'function' ? URL.createObjectURL(blob) : null;
      });
      setStatus('ready');
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 410 || err.code === 'E-TR-06') {
          // NL.01: giảng viên đã gỡ hoặc thay tài liệu bằng phiên bản mới.
          setStatus('changed');
          return;
        }
        if (err.status === 403) {
          // NL.03: không thuộc lớp học phần này — chặn ngay lập tức.
          setStatus('forbidden');
          onClose();
          return;
        }
      }
      // NL.02: lỗi kết nối mạng tạm thời khi tải tệp PDF.
      setStatus('network_error');
    }
  }, [classId, citation, initialStatus, onClose]);

  useEffect(() => {
    void loadPdf();
    return () => {
      setBlobUrl((prev) => {
        if (prev && typeof URL?.revokeObjectURL === 'function') URL.revokeObjectURL(prev);
        return null;
      });
    };
  }, [loadPdf]);

  if (!citation || status === 'forbidden') return null;

  const isSourceChanged = status === 'changed';
  const isNetworkError = status === 'network_error';
  const isLoading = status === 'loading';
  const isAtCitedPage = page === citation.pageNumber;
  const maxPage = totalPages && totalPages >= citation.pageNumber ? totalPages : Math.max(page + 12, citation.pageNumber);

  const handleZoomOut = () => {
    setFitWidth(false);
    setZoom((z) => {
      const idx = ZOOM_STEPS.findIndex((s) => s >= z);
      return ZOOM_STEPS[Math.max(0, (idx === -1 ? 2 : idx) - 1)];
    });
  };

  const handleZoomIn = () => {
    setFitWidth(false);
    setZoom((z) => {
      const idx = ZOOM_STEPS.findIndex((s) => s >= z);
      return ZOOM_STEPS[Math.min(ZOOM_STEPS.length - 1, (idx === -1 ? 2 : idx) + 1)];
    });
  };

  const handleAskAboutPage = () => {
    if (isSourceChanged || !onAskAboutPage) return;
    onAskAboutPage(
      `Giải thích rõ hơn giúp mình nội dung tại [${citation.fileName}, trang ${page}]: `,
    );
  };

  return (
    <aside
      aria-label="Trình xem PDF Đối chiếu 2 cột"
      className={
        className ??
        'fixed inset-0 z-40 flex flex-col overflow-hidden bg-white lg:static lg:z-auto lg:w-[45%] lg:min-w-[440px] lg:max-w-[648px] lg:shrink-0 lg:rounded-lg lg:border lg:border-hust-subtle lg:shadow-[0_1px_3px_rgba(0,0,0,0.04)]'
      }
    >
      {/* Mobile / Tablet Slide-over Back Bar (< 1024px — FC.TGAR.TDP.TD.02 & FC.TGAR.TDP.05) */}
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-hust-subtle bg-hust-page px-4 lg:hidden">
        <button
          type="button"
          onClick={onClose}
          className="flex items-center gap-1.5 rounded px-2 py-1 text-xs font-semibold text-hust-action outline-none hover:bg-hust-support focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.15)]"
        >
          ← Quay lại cuộc trò chuyện
        </button>
        <span className="font-mono text-[11px] font-medium text-hust-secondary">
          Trang {page}
        </span>
      </div>

      {/* Viewer Header Bar (FC.TGAR.TDP.01 & FC.TGAR.TDP.05 — Base Figma 10:460: 52px single unified toolbar) */}
      <header className="flex h-[52px] shrink-0 items-center justify-between gap-2 border-b border-hust-subtle bg-white px-4">
        {/* File name (Figma 10:484) */}
        <div className="flex min-w-0 items-center gap-2">
          <img src={pdfIcon} alt="" className="size-4 shrink-0" />
          <span
            title={`${citation.fileName} — Trang ${page}${totalPages ? `/${totalPages}` : ''}`}
            className="truncate text-[13px] font-semibold leading-5 text-hust-ink max-w-[160px] sm:max-w-[200px] xl:max-w-[240px]"
          >
            {citation.fileName} — Trang {page}
            {totalPages ? `/${totalPages}` : ''}
          </span>
        </div>

        {/* Page Navigation (‹ 18 / 42 › — Figma 10:488) */}
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            disabled={page <= 1 || isSourceChanged}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            aria-label="Trang trước"
            className="flex size-7 items-center justify-center rounded text-xs font-semibold text-hust-ink hover:bg-hust-support disabled:cursor-not-allowed disabled:opacity-30"
          >
            ‹
          </button>
          <div className="flex h-7 min-w-[34px] items-center justify-center rounded border border-hust-border bg-white px-1.5 font-mono text-xs font-semibold text-hust-ink">
            {page}
          </div>
          <span className="font-mono text-xs text-hust-secondary">
            / {totalPages || '…'}
          </span>
          <button
            type="button"
            disabled={page >= maxPage || isSourceChanged}
            onClick={() => setPage((p) => Math.min(maxPage, p + 1))}
            aria-label="Trang sau"
            className="flex size-7 items-center justify-center rounded text-xs font-semibold text-hust-ink hover:bg-hust-support disabled:cursor-not-allowed disabled:opacity-30"
          >
            ›
          </button>
          {!isAtCitedPage && !isSourceChanged && (
            <button
              type="button"
              onClick={() => setPage(citation.pageNumber)}
              className="ml-1 hidden sm:flex h-6 items-center rounded border border-hust-line bg-hust-page px-1.5 text-[10px] font-medium text-hust-action outline-none hover:bg-hust-support"
            >
              Về trang {citation.pageNumber}
            </button>
          )}
        </div>

        {/* Zoom Controls & Ask & Close (Figma 10:498) */}
        <div className="flex shrink-0 items-center gap-2">
          {/* Zoom controls */}
          <div className="flex items-center gap-0.5" role="group" aria-label="Phóng to và thu nhỏ trang PDF">
            <button
              type="button"
              disabled={zoom <= 50 || isSourceChanged}
              onClick={handleZoomOut}
              aria-label="Thu nhỏ"
              className="flex size-6 items-center justify-center rounded text-xs font-bold text-hust-ink hover:bg-hust-support disabled:cursor-not-allowed disabled:opacity-30"
            >
              −
            </button>
            <span className="min-w-[34px] text-center font-mono text-[11px] font-medium text-hust-secondary">
              {zoom}%
            </span>
            <button
              type="button"
              disabled={zoom >= 200 || isSourceChanged}
              onClick={handleZoomIn}
              aria-label="Phóng to"
              className="flex size-6 items-center justify-center rounded text-xs font-bold text-hust-ink hover:bg-hust-support disabled:cursor-not-allowed disabled:opacity-30"
            >
              +
            </button>
            <button
              type="button"
              disabled={isSourceChanged}
              aria-pressed={fitWidth}
              onClick={() => {
                setFitWidth(true);
                setZoom(100);
              }}
              className={`ml-1 hidden xl:inline-flex h-6 items-center rounded border px-1.5 text-[10px] font-medium outline-none ${
                fitWidth && !isSourceChanged
                  ? 'border-hust-action bg-hust-action text-white'
                  : 'border-hust-subtle bg-white text-hust-secondary hover:bg-hust-support'
              } disabled:cursor-not-allowed disabled:opacity-40`}
            >
              Vừa khung (Fit Width)
            </button>
          </div>

          {/* Nút "Hỏi thêm về trang này" (Figma 10:507) */}
          <button
            type="button"
            disabled={isSourceChanged}
            onClick={handleAskAboutPage}
            className="flex h-7 items-center gap-1 rounded border border-hust-subtle bg-white px-2 text-[11px] font-semibold text-hust-action outline-none hover:bg-hust-support focus-visible:shadow-[0_0_0_2px_rgba(24,24,27,0.15)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span className="text-xs leading-none">+</span>
            <span className="whitespace-nowrap">Hỏi thêm về trang này</span>
          </button>

          {/* Desktop Close Button (×) (Figma 10:511) */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng khung trình xem PDF"
            className="flex size-7 shrink-0 items-center justify-center rounded text-hust-secondary outline-none hover:bg-hust-support hover:text-hust-ink text-base leading-none focus-visible:shadow-[0_0_0_2px_rgba(24,24,27,0.15)]"
          >
            ×
          </button>
        </div>
      </header>

      {/* Main Viewer Canvas Workspace (Figma node 10:461: p-4 lg:p-6, flex-1, overflow-hidden) */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-hust-support p-4 lg:p-6">
        {isLoading && (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-md border border-hust-subtle bg-white p-8 text-center shadow-sm">
            <p className="text-xs font-medium text-hust-secondary">
              Đang tải trang {citation.pageNumber} của tài liệu {citation.fileName}…
            </p>
          </div>
        )}

        {/* NL.01 / FC.TGAR.TDP.06: Khung dự phòng "Tài liệu gốc đã thay đổi" (410 E-TR-06) */}
        {isSourceChanged && (
          <div
            role="status"
            className="flex flex-col gap-3 rounded-md border border-hust-amberborder bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between gap-2 border-b border-hust-subtle pb-3">
              <span className="rounded border border-hust-amberborder bg-hust-amberbg px-2 py-0.5 text-[11px] font-semibold text-hust-warning">
                Chế độ Xem đoạn trích dẫn lưu trữ (BR-06)
              </span>
              <span className="font-mono text-[11px] font-medium text-hust-secondary">
                {citation.fileName} • Trang {citation.pageNumber}
              </span>
            </div>

            <h3 className="text-sm font-bold text-hust-ink">Tài liệu gốc đã thay đổi</h3>
            <p className="text-xs leading-5 text-hust-secondary">
              Tài liệu bài giảng này đã được Giảng viên cập nhật hoặc gỡ bỏ sau thời điểm câu trả lời được tạo. Dưới đây là nguyên văn đoạn trích dẫn tại Trang {citation.pageNumber} đã được hệ thống lưu lại:
            </p>

            <blockquote className="rounded-md border border-hust-amberborder border-l-4 border-l-hust-warning bg-hust-amberbg p-3.5 text-[13px] font-medium leading-5 text-hust-ink">
              {citation.quotedText || `Đoạn trích dẫn tại ${citation.label} đã được lưu trữ từ phiên trả lời gốc.`}
            </blockquote>
          </div>
        )}

        {/* NL.02 / FC.TGAR.TDP.07: Khung thông báo lỗi tải PDF & Nút Tải lại trang PDF */}
        {isNetworkError && (
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-md border border-hust-errorborder bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold leading-5 text-hust-error">
                Không thể tải trang tài liệu PDF do kết nối mạng gián đoạn.
              </p>
              <button
                type="button"
                onClick={() => void loadPdf()}
                className="shrink-0 rounded border border-hust-action bg-hust-action px-3 py-1.5 text-xs font-semibold text-white outline-none hover:opacity-90 focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.2)]"
              >
                Tải lại trang PDF
              </button>
            </div>

            {citation.quotedText && (
              <div className="flex flex-col gap-1.5 rounded-md border border-hust-amberborder border-l-4 border-l-hust-warning bg-hust-amberbg p-3.5">
                <span className="text-[10px] font-bold uppercase tracking-wide text-hust-warning">
                  Đoạn trích dẫn lưu trữ • Trang {citation.pageNumber}
                </span>
                <p className="text-[13px] font-medium leading-5 text-hust-ink">
                  {citation.quotedText}
                </p>
              </div>
            )}
          </div>
        )}

        {/* CB.03 & CB.04 / FC.TGAR.TDP.03: Vùng hiển thị trang PDF kèm lớp tô sáng đoạn trích dẫn chuẩn Figma 10:461 & 10:548 */}
        {status === 'ready' && (
          <div className="flex flex-1 flex-col overflow-hidden min-h-0">
            {/* Lớp tô sáng đoạn trích dẫn nguồn (Figma node 10:548, 10:550) */}
            {citation.quotedText && (
              <div
                aria-label="Đoạn văn bản nguồn được tô sáng"
                className="mb-3 shrink-0 rounded-md border border-[#ca8a04]/40 bg-[#fefce8] p-3 shadow-sm transition-all"
              >
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[11px] font-bold text-amber-900">
                    <img src={pinIcon} alt="" className="size-3" />
                    ★ Vùng trích dẫn nguồn • Trang {citation.pageNumber}
                  </span>
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-800">
                    Khớp 100% ngữ cảnh RAG
                  </span>
                </div>
                <mark className="bg-transparent text-xs font-medium leading-[19px] text-amber-950">
                  “{citation.quotedText}”
                </mark>
              </div>
            )}

            {/* Khung hiển thị PDF toàn màn hình (Figma node 10:462) */}
            <div className="flex flex-1 flex-col overflow-hidden rounded-md border border-hust-border bg-white shadow-[0_4px_12px_rgba(0,0,0,0.06)] min-h-0">
              {blobUrl ? (
                <iframe
                  key={`${blobUrl}#page=${page}`}
                  src={`${blobUrl}#page=${page}&view=FitH&toolbar=0&navpanes=0`}
                  title={`${citation.fileName} — Trang ${page}`}
                  className="size-full flex-1 border-none bg-white"
                />
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
                  <div className="flex size-12 items-center justify-center rounded-full bg-hust-support">
                    <img src={pdfIcon} alt="" className="size-6" />
                  </div>
                  <p className="text-sm font-semibold text-hust-ink">
                    {citation.fileName} — Trang {page}
                  </p>
                  <p className="max-w-[420px] text-xs leading-5 text-hust-secondary">
                    Trang tài liệu bài giảng đã được bóc tách và đối chiếu trực tiếp với kho tri thức của lớp học phần.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
