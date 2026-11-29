import { useEffect, useState } from 'react';
import type { QuizGenerationConfigState } from '@/types/quiz';
import type { Material } from '@/api/materials';
import { errorMessage } from '@/api/errors';
import bookIcon from '@/assets/tutor/book.svg';
import pdfIcon from '@/assets/tutor/pdf1.svg';

export interface QuizGenerationConfigProps {
  initialConfig: QuizGenerationConfigState;
  /** Danh sách tài liệu đang hoạt động của lớp từ `listMaterials(classId)`. */
  materials?: Material[];
  courseCode?: string;
  roleLabel?: string;
  instructorInitials?: string;
  showTopNav?: boolean;
  onBackToCourse?: () => void;
  onStart: (config: QuizGenerationConfigState) => void | Promise<void>;
  onCancel: () => void;
  submitting?: boolean;
  submitError?: string | null;
  className?: string;
}

function recalcBloomCounts(
  total: number,
  recognizePercent: number,
  understandPercent: number,
) {
  const recognizeCount = Math.round((total * recognizePercent) / 100);
  const understandCount = Math.round((total * understandPercent) / 100);
  const applyCount = Math.max(0, total - recognizeCount - understandCount);
  return { recognizeCount, understandCount, applyCount };
}

export function QuizGenerationConfig({
  initialConfig,
  materials = [],
  courseCode = 'CS101',
  roleLabel = 'Vai trò: Giảng viên phụ trách',
  instructorInitials = 'TP',
  showTopNav = true,
  onBackToCourse,
  onStart,
  onCancel,
  submitting = false,
  submitError = null,
  className = '',
}: QuizGenerationConfigProps) {
  const [config, setConfig] = useState<QuizGenerationConfigState>(initialConfig);
  const [showDocPicker, setShowDocPicker] = useState(false);

  // Đồng bộ khi initialConfig thay đổi sau khi tải danh sách tài liệu thật từ API
  useEffect(() => {
    setConfig(initialConfig);
  }, [initialConfig]);

  const handleSelectMaterial = (mat: Material) => {
    const maxPage = mat.pageCount && mat.pageCount > 0 ? mat.pageCount : 20;
    setConfig((prev) => ({
      ...prev,
      sourceDocId: mat.id,
      sourceDocName: mat.fileName || mat.title,
      totalDocPages: mat.pageCount,
      hasTextLayer: mat.hasTextLayer,
      fromPage: 1,
      toPage: Math.min(maxPage, 100),
      scopeSummary: mat.topicName
        ? `${mat.topicCode ? mat.topicCode + ': ' : ''}${mat.topicName}`
        : mat.title,
    }));
    setShowDocPicker(false);
  };

  const handleTotalChange = (delta: number) => {
    const nextTotal = Math.max(1, Math.min(50, config.totalQuestions + delta));
    const counts = recalcBloomCounts(
      nextTotal,
      config.bloomDistribution.recognizePercent,
      config.bloomDistribution.understandPercent,
    );

    setConfig({
      ...config,
      totalQuestions: nextTotal,
      bloomDistribution: {
        ...config.bloomDistribution,
        ...counts,
      },
    });
  };

  const handleRatioChange = (
    key: 'recognizePercent' | 'understandPercent' | 'applyPercent',
    rawVal: string,
  ) => {
    const val = Math.max(0, Math.min(100, parseInt(rawVal, 10) || 0));
    const nextDist = {
      ...config.bloomDistribution,
      [key]: val,
    };
    const counts = recalcBloomCounts(
      config.totalQuestions,
      nextDist.recognizePercent,
      nextDist.understandPercent,
    );
    setConfig({
      ...config,
      bloomDistribution: {
        ...nextDist,
        ...counts,
      },
    });
  };

  // Validate client-side theo đúng ràng buộc E-QG-02, E-QG-03, E-QG-04
  const totalBloomPercent =
    config.bloomDistribution.recognizePercent +
    config.bloomDistribution.understandPercent +
    config.bloomDistribution.applyPercent;
  const isBloomValid = totalBloomPercent === 100;
  const bloomErrorText = !isBloomValid
    ? errorMessage('E-QG-04').replace('{tong_phan_tram}', String(totalBloomPercent))
    : null;

  const maxAllowedPage = config.totalDocPages && config.totalDocPages > 0 ? config.totalDocPages : null;
  const pageSpan = config.toPage - config.fromPage;
  const isPageRangeValid =
    Number.isInteger(config.fromPage) &&
    Number.isInteger(config.toPage) &&
    config.fromPage >= 1 &&
    config.toPage >= config.fromPage &&
    pageSpan >= 0 &&
    pageSpan <= 100 &&
    (maxAllowedPage === null || config.toPage <= maxAllowedPage);

  const pageRangeErrorText = !isPageRangeValid
    ? errorMessage('E-QG-03').replace(
        '{tong_so_trang}',
        String(maxAllowedPage ?? 'tối đa'),
      )
    : null;

  const isTextLayerValid = config.hasTextLayer !== false;
  const textLayerErrorText = !isTextLayerValid ? errorMessage('E-QG-02') : null;

  const canSubmit =
    Boolean(config.sourceDocId) &&
    isBloomValid &&
    isPageRangeValid &&
    isTextLayerValid &&
    config.totalQuestions >= 1 &&
    config.totalQuestions <= 50 &&
    !submitting;

  return (
    <div
      className={`flex min-h-screen w-full flex-col bg-hust-page font-sans ${className}`}
      data-node-id="43:416"
    >
      {/* Thanh điều hướng toàn cục (Figma node 43:417 - Top navigation, h-56px) */}
      {showTopNav && (
        <header
          className="flex h-14 w-full shrink-0 items-center justify-between border-b border-hust-subtle bg-white px-8"
          data-node-id="43:417"
        >
          <div className="flex items-center gap-4" data-node-id="43:424">
            <div className="flex items-center gap-2" data-node-id="43:425">
              <span
                className="flex size-4 items-center justify-center rounded-sm bg-hust-action"
                data-node-id="43:426"
              >
                <img src={bookIcon} alt="" className="size-[11px]" />
              </span>
              <span
                className="text-sm font-semibold leading-5 text-hust-ink"
                data-node-id="43:429"
              >
                AI Learning Platform
              </span>
            </div>

            <div className="h-4 w-px bg-hust-subtle" data-node-id="43:430" aria-hidden />

            <button
              type="button"
              onClick={onBackToCourse ?? onCancel}
              data-node-id="43:431"
              className="flex h-8 items-center justify-center rounded-md border border-hust-subtle bg-white px-3 text-xs font-medium leading-[18px] text-hust-ink hover:bg-hust-support outline-none focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.15)]"
            >
              ← Quay lại môn học
            </button>

            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2.5 text-xs leading-[18px] text-hust-placeholder"
              data-node-id="43:433"
            >
              <span data-node-id="43:434">{courseCode}</span>
              <span data-node-id="43:435" aria-hidden>
                /
              </span>
              <span data-node-id="43:436">Ngân hàng đề trắc nghiệm</span>
            </nav>
          </div>

          <div className="flex items-center gap-3" data-node-id="43:437">
            <span
              className="text-xs leading-[18px] text-hust-secondary"
              data-node-id="43:438"
            >
              {roleLabel}
            </span>
            <div
              className="flex size-[30px] items-center justify-center rounded-full border border-hust-subtle bg-hust-support text-[11px] font-semibold leading-[18px] text-hust-ink"
              data-node-id="43:439"
            >
              {instructorInitials}
            </div>
          </div>
        </header>
      )}

      <div className="mx-auto flex w-full max-w-[960px] flex-col gap-6 px-4 pt-6 pb-12 sm:px-0">
        {/* Tiêu đề & Giới thiệu tính năng (Figma node 43:418) */}
        <div className="flex flex-col gap-1.5" data-node-id="43:418">
          <h1 className="text-[22px] font-bold tracking-tight text-hust-ink">
            Tự động sinh bộ câu hỏi trắc nghiệm bằng AI
          </h1>
          <p className="text-[13px] leading-5 text-hust-secondary">
            Bóc tách tự động từ bài giảng số, phân rã theo thang đo nhận thức Bloom và chuẩn hóa JSON Schema.
          </p>
        </div>

      {submitError && (
        <div
          role="alert"
          className="rounded-md border border-hust-errorborder bg-hust-errorbg px-4 py-3 text-xs font-medium text-hust-error"
        >
          {submitError}
        </div>
      )}

      {/* Thẻ cấu hình chính (Figma node 43:419) */}
      <div className="flex flex-col gap-6 rounded-lg border border-hust-subtle bg-white p-8 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
        {/* 1. Tài liệu nguồn trích xuất (Figma node 43:420) */}
        <section aria-labelledby="heading-source-doc" className="flex flex-col gap-3">
          <h2
            id="heading-source-doc"
            className="text-[11px] font-semibold uppercase tracking-[0.55px] text-hust-placeholder"
          >
            1. Tài liệu nguồn trích xuất
          </h2>

          <div className="flex items-center justify-between rounded-md border border-hust-subtle bg-hust-page px-4 py-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <img src={pdfIcon} alt="" className="size-5 shrink-0" />
              <span className="text-[13px] font-semibold text-hust-ink">
                {config.sourceDocName || 'Chưa chọn tài liệu'}
              </span>
              {config.totalDocPages !== null && (
                <span className="text-xs text-hust-success">
                  • {config.totalDocPages} trang
                </span>
              )}
              <span
                className={`text-xs ${
                  isTextLayerValid ? 'text-hust-success' : 'text-hust-error font-medium'
                }`}
              >
                • {isTextLayerValid ? 'Đã bóc tách Text Layer' : 'Bản scan không có Text Layer'}
              </span>
            </div>
            {materials.length > 1 && (
              <button
                type="button"
                onClick={() => setShowDocPicker((v) => !v)}
                className="text-xs font-medium text-hust-secondary hover:text-hust-ink outline-none underline"
              >
                {showDocPicker ? 'Đóng danh sách' : 'Đổi tệp khác'}
              </button>
            )}
          </div>

          {showDocPicker && materials.length > 0 && (
            <div className="flex flex-col gap-1.5 rounded-md border border-hust-line bg-white p-2.5 shadow-sm">
              <span className="px-2 py-1 text-[11px] font-semibold uppercase text-hust-placeholder">
                Chọn học liệu của lớp ({materials.length} tệp):
              </span>
              {materials.map((mat) => {
                const isSelected = mat.id === config.sourceDocId;
                return (
                  <button
                    key={mat.id}
                    type="button"
                    onClick={() => handleSelectMaterial(mat)}
                    className={`flex items-center justify-between rounded px-3 py-2 text-left text-xs transition-colors ${
                      isSelected
                        ? 'bg-hust-support font-semibold text-hust-ink'
                        : 'text-hust-secondary hover:bg-hust-page hover:text-hust-ink'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <span>{mat.fileName || mat.title}</span>
                      {mat.topicName && (
                        <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[10px] text-stone-600">
                          {mat.topicName}
                        </span>
                      )}
                    </div>
                    <span className="shrink-0 text-[11px] text-hust-placeholder">
                      {mat.pageCount ? `${mat.pageCount} trang` : mat.fileType.toUpperCase()}
                      {!mat.hasTextLayer ? ' • Không có Text Layer' : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {textLayerErrorText && (
            <p role="alert" className="text-xs font-medium text-hust-error">
              {textLayerErrorText}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <span className="text-[13px] font-medium text-hust-ink">
              Khoảng trang cần sinh đề:
            </span>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={maxAllowedPage ?? undefined}
                value={config.fromPage}
                onChange={(e) =>
                  setConfig({ ...config, fromPage: parseInt(e.target.value, 10) || 1 })
                }
                aria-label="Từ trang"
                className={`h-9 w-16 rounded border bg-white text-center font-mono text-[13px] font-semibold text-hust-ink outline-none ${
                  isPageRangeValid
                    ? 'border-hust-line focus:border-hust-action'
                    : 'border-hust-error bg-hust-errorbg'
                }`}
              />
              <span className="text-[13px] text-hust-placeholder">đến</span>
              <input
                type="number"
                min={1}
                max={maxAllowedPage ?? undefined}
                value={config.toPage}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    toPage: parseInt(e.target.value, 10) || 1,
                  })
                }
                aria-label="Đến trang"
                className={`h-9 w-16 rounded border bg-white text-center font-mono text-[13px] font-semibold text-hust-ink outline-none ${
                  isPageRangeValid
                    ? 'border-hust-line focus:border-hust-action'
                    : 'border-hust-error bg-hust-errorbg'
                }`}
              />
            </div>
            <span className="text-xs text-hust-placeholder">
              (Phạm vi: {Math.max(0, config.toPage - config.fromPage + 1)} trang
              {config.scopeSummary ? ` — ${config.scopeSummary}` : ''})
            </span>
          </div>

          {pageRangeErrorText && (
            <p role="alert" className="text-xs font-medium text-hust-error">
              {pageRangeErrorText}
            </p>
          )}
        </section>

        {/* 2. Số lượng & Phân bổ thang đo Bloom (Figma node 43:421) */}
        <section aria-labelledby="heading-bloom" className="flex flex-col gap-3">
          <h2
            id="heading-bloom"
            className="text-[11px] font-semibold uppercase tracking-[0.55px] text-hust-placeholder"
          >
            2. Số lượng & Phân bổ thang đo Bloom
          </h2>

          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium text-hust-ink">
              Tổng số câu hỏi cần tạo (1–50 câu):
            </span>
            <div className="flex h-9 items-center rounded border border-hust-line bg-white px-2">
              <button
                type="button"
                onClick={() => handleTotalChange(-1)}
                disabled={config.totalQuestions <= 1}
                aria-label="Giảm số câu"
                className="flex size-6 items-center justify-center text-base font-medium text-hust-secondary hover:text-hust-ink disabled:opacity-30"
              >
                −
              </button>
              <span className="min-w-[64px] text-center font-mono text-[13px] font-semibold text-hust-ink">
                {config.totalQuestions} câu
              </span>
              <button
                type="button"
                onClick={() => handleTotalChange(1)}
                disabled={config.totalQuestions >= 50}
                aria-label="Tăng số câu"
                className="flex size-6 items-center justify-center text-base font-medium text-hust-secondary hover:text-hust-ink disabled:opacity-30"
              >
                +
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {/* Nhận biết (recognize) */}
            <div className="flex flex-col gap-1.5 rounded-md border border-hust-subtle bg-hust-page p-3.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="ratio-recognize" className="text-xs font-medium text-hust-ink">
                  Nhận biết (%)
                </label>
                <input
                  id="ratio-recognize"
                  type="number"
                  min={0}
                  max={100}
                  value={config.bloomDistribution.recognizePercent}
                  onChange={(e) => handleRatioChange('recognizePercent', e.target.value)}
                  className="h-7 w-16 rounded border border-hust-line bg-white px-1.5 text-center font-mono text-xs font-semibold text-hust-ink outline-none focus:border-hust-action"
                />
              </div>
              <span className="font-mono text-lg font-semibold text-hust-ink">
                {config.bloomDistribution.recognizeCount} câu
              </span>
            </div>

            {/* Thông hiểu (understand) */}
            <div className="flex flex-col gap-1.5 rounded-md border border-[#bae6fd] bg-[#f0f9ff] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="ratio-understand" className="text-xs font-medium text-[#0369a1]">
                  Thông hiểu (%)
                </label>
                <input
                  id="ratio-understand"
                  type="number"
                  min={0}
                  max={100}
                  value={config.bloomDistribution.understandPercent}
                  onChange={(e) => handleRatioChange('understandPercent', e.target.value)}
                  className="h-7 w-16 rounded border border-[#bae6fd] bg-white px-1.5 text-center font-mono text-xs font-semibold text-[#0369a1] outline-none focus:border-[#0284c7]"
                />
              </div>
              <span className="font-mono text-lg font-semibold text-[#0369a1]">
                {config.bloomDistribution.understandCount} câu
              </span>
            </div>

            {/* Vận dụng (apply) */}
            <div className="flex flex-col gap-1.5 rounded-md border border-[#bbf7d0] bg-hust-successbg p-3.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="ratio-apply" className="text-xs font-medium text-hust-success">
                  Vận dụng (%)
                </label>
                <input
                  id="ratio-apply"
                  type="number"
                  min={0}
                  max={100}
                  value={config.bloomDistribution.applyPercent}
                  onChange={(e) => handleRatioChange('applyPercent', e.target.value)}
                  className="h-7 w-16 rounded border border-[#bbf7d0] bg-white px-1.5 text-center font-mono text-xs font-semibold text-hust-success outline-none focus:border-hust-success"
                />
              </div>
              <span className="font-mono text-lg font-semibold text-hust-success">
                {config.bloomDistribution.applyCount} câu
              </span>
            </div>
          </div>

          {/* Thanh trực quan phân bổ % (Figma node 43:483) */}
          <div className="flex flex-col gap-1.5 pt-1">
            <div className="flex h-2 w-full overflow-hidden rounded-full bg-hust-subtle">
              <div
                style={{ width: `${Math.min(100, config.bloomDistribution.recognizePercent)}%` }}
                className="bg-hust-action transition-all"
                title={`Nhận biết: ${config.bloomDistribution.recognizePercent}%`}
              />
              <div
                style={{ width: `${Math.min(100, config.bloomDistribution.understandPercent)}%` }}
                className="bg-[#0284c7] transition-all"
                title={`Thông hiểu: ${config.bloomDistribution.understandPercent}%`}
              />
              <div
                style={{ width: `${Math.min(100, config.bloomDistribution.applyPercent)}%` }}
                className="bg-hust-success transition-all"
                title={`Vận dụng: ${config.bloomDistribution.applyPercent}%`}
              />
            </div>
            <p
              role={isBloomValid ? undefined : 'alert'}
              className={`text-[11px] font-medium ${
                isBloomValid ? 'text-hust-success' : 'text-hust-error'
              }`}
            >
              {isBloomValid ? '✓ Tổng phân bổ đạt đúng 100%' : `⚠ ${bloomErrorText}`}
            </p>
          </div>
        </section>

        {/* 3. Ràng buộc sư phạm & Định dạng (Figma node 43:422) */}
        <section aria-labelledby="heading-constraints" className="flex flex-col gap-3">
          <h2
            id="heading-constraints"
            className="text-[11px] font-semibold uppercase tracking-[0.55px] text-hust-placeholder"
          >
            3. Ràng buộc sư phạm & Định dạng
          </h2>

          <div className="flex flex-wrap items-center gap-6">
            <label className="flex cursor-pointer items-center gap-2.5 select-none">
              <input
                type="checkbox"
                checked={config.autoDetailedExplanation}
                onChange={(e) =>
                  setConfig({ ...config, autoDetailedExplanation: e.target.checked })
                }
                className="size-4 rounded border-hust-line text-hust-action focus:ring-hust-action"
              />
              <span className="text-[13px] text-hust-ink">
                Tự động sinh kèm Lời giải chi tiết & Trích dẫn số trang đối chiếu
              </span>
            </label>

            <div className="flex items-center gap-2">
              <label htmlFor="quiz-language" className="text-xs font-medium text-hust-secondary">
                Ngôn ngữ câu hỏi:
              </label>
              <select
                id="quiz-language"
                value={config.language ?? 'vi'}
                onChange={(e) =>
                  setConfig({ ...config, language: e.target.value as 'vi' | 'en' })
                }
                className="h-8 rounded border border-hust-line bg-white px-2.5 text-xs font-medium text-hust-ink outline-none focus:border-hust-action"
              >
                <option value="vi">Tiếng Việt</option>
                <option value="en">Tiếng Anh (English)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-1.5 pt-1">
            <label htmlFor="ai-focus-note" className="text-xs font-medium text-hust-secondary">
              Ghi chú trọng tâm cho AI (Tùy chọn, tối đa 1.000 ký tự):
            </label>
            <input
              id="ai-focus-note"
              type="text"
              maxLength={1000}
              value={config.aiFocusNote}
              onChange={(e) => setConfig({ ...config, aiFocusNote: e.target.value })}
              placeholder="Nhập ghi chú định hướng nội dung hoặc thuật toán trọng tâm..."
              className="h-10 w-full rounded-md border border-hust-line bg-white px-3 text-[12px] text-hust-ink outline-none placeholder:text-hust-placeholder focus:border-hust-action"
            />
          </div>
        </section>
      </div>

      {/* Hành động dưới đáy (Figma node 43:423) */}
      <div className="flex items-center justify-between" data-node-id="43:423">
        <button
          type="button"
          onClick={onCancel}
          className="text-[13px] text-hust-placeholder hover:text-hust-ink outline-none"
        >
          Hủy thao tác
        </button>
        <button
          type="button"
          disabled={!canSubmit}
          onClick={() => void onStart(config)}
          className="flex h-10 items-center justify-center rounded-md bg-hust-action px-5 text-[13px] font-semibold text-white shadow-sm outline-none hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {submitting
            ? 'Đang gửi yêu cầu sinh đề…'
            : `Bắt đầu sinh ${config.totalQuestions} câu hỏi bằng AI →`}
        </button>
      </div>
      </div>
    </div>
  );
}
export default QuizGenerationConfig;
