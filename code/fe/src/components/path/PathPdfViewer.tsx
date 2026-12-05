import { useEffect, useState } from 'react';
import { ApiError, NETWORK_ERROR_CODE } from '@/api/client';
import { fetchPathMaterialDocument } from '@/api/path';

interface PathPdfViewerProps {
  classId: string;
  materialId: string;
  fileName: string | null;
  pageFrom: number;
  pageTo: number;
  onClose: () => void;
}

const MISSING_FILE_MSG =
  'Tài liệu học tập hiện không còn khả dụng trên hệ thống. Vui lòng liên hệ Giảng viên để cập nhật.';
const NETWORK_ERR_MSG =
  'Không kết nối được tới máy chủ. Kiểm tra lại đường truyền rồi thử lại.';

/**
 * Khung xem tài liệu PDF phục vụ Nhiệm vụ 1 của tuần (`FC.LTHT.TDT`).
 * Mở trực tiếp tại `#page={pageFrom}` qua `GET /api/path/classes/:classId/materials/:materialId/view`.
 */
export function PathPdfViewer({
  classId,
  materialId,
  fileName,
  pageFrom,
  pageTo,
  onClose,
}: PathPdfViewerProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [resolvedName, setResolvedName] = useState(fileName || 'Tai-lieu-hoc-tap.pdf');
  const [loading, setLoading] = useState(true);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    setLoading(true);
    setErrorText(null);
    setBlobUrl(null);

    fetchPathMaterialDocument(classId, materialId)
      .then(({ blob, fileName: serverName }) => {
        if (!active) return;
        createdUrl = URL.createObjectURL(blob);
        setBlobUrl(createdUrl);
        if (serverName) setResolvedName(serverName);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError) {
          if (err.status === 410 || err.code === 'E-TR-06') {
            setErrorText(MISSING_FILE_MSG);
          } else if (err.code === NETWORK_ERROR_CODE || err.status === 0) {
            setErrorText(NETWORK_ERR_MSG);
          } else {
            setErrorText(err.message || MISSING_FILE_MSG);
          }
        } else {
          setErrorText(NETWORK_ERR_MSG);
        }
        setLoading(false);
      });

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [classId, materialId, reloadNonce]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Đọc tài liệu ${resolvedName}`}
    >
      <div className="flex h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-[8px] border border-zinc-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50 px-4 py-3">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900">{resolvedName}</h3>
            <p className="text-xs text-zinc-500">
              Đang mở tại trang {pageFrom} (phạm vi tuần: trang {pageFrom}–{pageTo})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[6px] border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
          >
            Đóng tài liệu
          </button>
        </div>

        <div className="flex flex-1 items-center justify-center bg-zinc-100 p-4">
          {loading ? (
            <div className="text-sm text-zinc-600">Đang tải tài liệu PDF...</div>
          ) : errorText ? (
            <div className="max-w-md rounded-[8px] border border-red-200 bg-white p-5 text-center shadow-sm">
              <p className="text-sm font-medium text-red-700">{errorText}</p>
              <div className="mt-4 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setReloadNonce((n) => n + 1)}
                  className="rounded-[6px] bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
                >
                  Thử lại
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-[6px] border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                >
                  Đóng
                </button>
              </div>
            </div>
          ) : blobUrl ? (
            <iframe
              title={resolvedName}
              src={`${blobUrl}#page=${pageFrom}`}
              className="h-full w-full rounded-[6px] border border-zinc-200 bg-white"
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
