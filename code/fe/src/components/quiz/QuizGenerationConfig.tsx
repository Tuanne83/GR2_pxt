import { useState } from 'react';
import type { QuizGenerationConfigState } from '@/types/quiz';
import pdfIcon from '@/assets/tutor/pdf1.svg';

export interface QuizGenerationConfigProps {
  initialConfig: QuizGenerationConfigState;
  onStart: (config: QuizGenerationConfigState) => void;
  onCancel: () => void;
  className?: string;
}

export function QuizGenerationConfig({
  initialConfig,
  onStart,
  onCancel,
  className = '',
}: QuizGenerationConfigProps) {
  const [config, setConfig] = useState<QuizGenerationConfigState>(initialConfig);

  const handleTotalChange = (delta: number) => {
    const nextTotal = Math.max(1, Math.min(50, config.totalQuestions + delta));
    const nbCount = Math.round((nextTotal * config.bloomDistribution.nhanBietPercent) / 100);
    const thCount = Math.round((nextTotal * config.bloomDistribution.thongHieuPercent) / 100);
    const vdCount = Math.max(0, nextTotal - nbCount - thCount);

    setConfig({
      ...config,
      totalQuestions: nextTotal,
      bloomDistribution: {
        ...config.bloomDistribution,
        nhanBietCount: nbCount,
        thongHieuCount: thCount,
        vanDungCount: vdCount,
      },
    });
  };

  const totalBloomPercent =
    config.bloomDistribution.nhanBietPercent +
    config.bloomDistribution.thongHieuPercent +
    config.bloomDistribution.vanDungPercent;
  const isBloomValid = totalBloomPercent === 100;

  return (
    <div className={`mx-auto flex w-full max-w-[960px] flex-col gap-6 ${className}`}>
      {/* Tiêu đề & Giới thiệu tính năng (Figma node 43:418) */}
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[22px] font-bold tracking-tight text-hust-ink">
          Tự động sinh bộ câu hỏi trắc nghiệm bằng AI
        </h1>
        <p className="text-[13px] leading-5 text-hust-secondary">
          Bóc tách tự động từ bài giảng số, phân rã theo thang đo nhận thức Bloom và chuẩn hóa JSON Schema.
        </p>
      </div>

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
            <div className="flex items-center gap-2.5">
              <img src={pdfIcon} alt="" className="size-5 shrink-0" />
              <span className="text-[13px] font-semibold text-hust-ink">
                {config.sourceDocName}
              </span>
              <span className="text-xs text-hust-success">
                • {config.totalDocPages} trang • Đã bóc tách Text Layer
              </span>
            </div>
            <button
              type="button"
              className="text-xs font-medium text-hust-secondary hover:text-hust-ink outline-none"
            >
              Đổi tệp khác
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <span className="text-[13px] font-medium text-hust-ink">
              Khoảng trang cần sinh đề:
            </span>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={config.toPage}
                value={config.fromPage}
                onChange={(e) =>
                  setConfig({ ...config, fromPage: parseInt(e.target.value, 10) || 1 })
                }
                aria-label="Từ trang"
                className="h-9 w-16 rounded border border-hust-line bg-white text-center font-mono text-[13px] font-semibold text-hust-ink outline-none focus:border-hust-action"
              />
              <span className="text-[13px] text-hust-placeholder">đến</span>
              <input
                type="number"
                min={config.fromPage}
                max={config.totalDocPages}
                value={config.toPage}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    toPage: parseInt(e.target.value, 10) || config.fromPage,
                  })
                }
                aria-label="Đến trang"
                className="h-9 w-16 rounded border border-hust-line bg-white text-center font-mono text-[13px] font-semibold text-hust-ink outline-none focus:border-hust-action"
              />
            </div>
            <span className="text-xs text-hust-placeholder">
              (Phạm vi: {Math.max(1, config.toPage - config.fromPage + 1)} trang — Chương 4: Cây AVL & Phép xoay)
            </span>
          </div>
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
              Tổng số câu hỏi cần tạo:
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
            {/* Nhận biết */}
            <div className="flex flex-col gap-1.5 rounded-md border border-hust-subtle bg-hust-page p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-hust-ink">
                  Nhận biết ({config.bloomDistribution.nhanBietPercent}%)
                </span>
              </div>
              <span className="font-mono text-lg font-semibold text-hust-ink">
                {config.bloomDistribution.nhanBietCount} câu
              </span>
            </div>

            {/* Thông hiểu */}
            <div className="flex flex-col gap-1.5 rounded-md border border-[#bae6fd] bg-[#f0f9ff] p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#0369a1]">
                  Thông hiểu ({config.bloomDistribution.thongHieuPercent}%)
                </span>
              </div>
              <span className="font-mono text-lg font-semibold text-[#0369a1]">
                {config.bloomDistribution.thongHieuCount} câu
              </span>
            </div>

            {/* Vận dụng */}
            <div className="flex flex-col gap-1.5 rounded-md border border-[#bbf7d0] bg-hust-successbg p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-hust-success">
                  Vận dụng ({config.bloomDistribution.vanDungPercent}%)
                </span>
              </div>
              <span className="font-mono text-lg font-semibold text-hust-success">
                {config.bloomDistribution.vanDungCount} câu
              </span>
            </div>
          </div>

          {/* Thanh trực quan phân bổ % (Figma node 43:483) */}
          <div className="flex flex-col gap-1.5 pt-1">
            <div className="flex h-2 w-full overflow-hidden rounded-full bg-hust-subtle">
              <div
                style={{ width: `${config.bloomDistribution.nhanBietPercent}%` }}
                className="bg-hust-action transition-all"
                title={`Nhận biết: ${config.bloomDistribution.nhanBietPercent}%`}
              />
              <div
                style={{ width: `${config.bloomDistribution.thongHieuPercent}%` }}
                className="bg-[#0284c7] transition-all"
                title={`Thông hiểu: ${config.bloomDistribution.thongHieuPercent}%`}
              />
              <div
                style={{ width: `${config.bloomDistribution.vanDungPercent}%` }}
                className="bg-hust-success transition-all"
                title={`Vận dụng: ${config.bloomDistribution.vanDungPercent}%`}
              />
            </div>
            <p
              className={`text-[11px] font-medium ${
                isBloomValid ? 'text-hust-success' : 'text-hust-error'
              }`}
            >
              {isBloomValid
                ? '✓ Tổng phân bổ đạt đúng 100%'
                : `⚠ Tổng phân bổ hiện là ${totalBloomPercent}% (phải đạt đúng 100%)`}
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

          <div className="flex flex-col gap-2.5">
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

            <label className="flex cursor-pointer items-center gap-2.5 select-none">
              <input
                type="checkbox"
                checked={config.semanticDeduplicationCheck}
                onChange={(e) =>
                  setConfig({ ...config, semanticDeduplicationCheck: e.target.checked })
                }
                className="size-4 rounded border-hust-line text-hust-action focus:ring-hust-action"
              />
              <span className="text-[13px] text-hust-ink">
                Quét trùng lặp ngữ nghĩa ≥ 90% với Ngân hàng đề hiện có
              </span>
            </label>
          </div>

          <div className="flex flex-col gap-1.5 pt-1">
            <label htmlFor="ai-focus-note" className="text-xs font-medium text-hust-secondary">
              Ghi chú trọng tâm cho AI (Tùy chọn):
            </label>
            <input
              id="ai-focus-note"
              type="text"
              value={config.aiFocusNote}
              onChange={(e) => setConfig({ ...config, aiFocusNote: e.target.value })}
              placeholder="Nhập ghi chú định hướng nội dung hoặc thuật toán trọng tâm..."
              className="h-10 w-full rounded-md border border-hust-line bg-white px-3 text-[12px] text-hust-ink outline-none placeholder:text-hust-placeholder focus:border-hust-action"
            />
          </div>
        </section>
      </div>

      {/* Hành động dưới đáy (Figma node 43:423) */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onCancel}
          className="text-[13px] text-hust-placeholder hover:text-hust-ink outline-none"
        >
          Hủy thao tác
        </button>
        <button
          type="button"
          disabled={!isBloomValid}
          onClick={() => onStart(config)}
          className="flex h-10 items-center justify-center rounded-md bg-hust-action px-5 text-[13px] font-semibold text-white shadow-sm outline-none hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Bắt đầu sinh {config.totalQuestions} câu hỏi bằng AI →
        </button>
      </div>
    </div>
  );
}
export default QuizGenerationConfig;
