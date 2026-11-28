import { useEffect, useRef, useState, type FormEvent } from 'react';
import { errorMessage } from '@/api/errors';
import activeDot from '@/assets/tutor/active.svg';
import botIcon from '@/assets/tutor/bot.svg';
import pinIcon from '@/assets/tutor/pin.svg';
import sendIcon from '@/assets/tutor/send.svg';

/** Một thẻ trích dẫn trang tài liệu — `FC.TGAR.HDS.CB.05`. */
export interface ChatCitation {
  materialId: string;
  fileName: string;
  pageNumber: number;
  /** Nhãn máy chủ ghép sẵn, vd "co-chu.pdf, trang 7" */
  label: string;
}

export interface ChatMessage {
  id: string;
  role: 'student' | 'ai';
  text: string;
  /** AI: tên tài liệu nguồn dùng cho nhãn "Dựa trên ..." */
  sourceDoc?: string;
  /** AI: mã tài liệu để đồng bộ cột trái khi bấm thẻ trích dẫn */
  sourceDocId?: string;
  /** AI: trích dẫn, vd "Slide_Chuong4_BST.pdf [Trang 18, Mục 4.3]" */
  citation?: string;
  /**
   * AI: huy hiệu chế độ sư phạm (`BR-05`) — máy chủ quyết định, giao diện chỉ
   * hiện. Vd `[Giải thích lý thuyết]`, `[Gợi ý tư duy Socratic]`.
   */
  badge?: string;
  /** AI: danh sách thẻ trích dẫn khi nối với máy chủ thật (`FC.TGAR.HDS`). */
  citations?: ChatCitation[];
  /** AI: đang truyền dở — hiện con trỏ nhấp nháy, chưa đính thẻ trích dẫn. */
  streaming?: boolean;
  /**
   * AI: khung thông báo thay cho câu trả lời.
   *
   * `refusal` cho `E-TR-03` (ngoài phạm vi tài liệu) — màu trung tính vì đây là
   * câu trả lời ĐÚNG của hệ thống, không phải sự cố. `error` cho `E-TR-02` /
   * `E-TR-05` — có thể thử lại.
   */
  notice?: { kind: 'refusal' | 'error'; code: string; message: string };
}

interface Props {
  sessionTitle: string;
  messages: ChatMessage[];
  onSend: (text: string) => void;
  /**
   * Mở rộng 2 cột trích dẫn PDF (`FC.TGAR.TDP`). Để trống thì ẩn nút — nhịp
   * hiện tại chưa có backend cho việc mở đúng trang.
   */
  pdfSplit?: boolean;
  onTogglePdfSplit?: () => void;
  onCitationClick?: (message: ChatMessage) => void;
  /** Hạn mức lượt hỏi trong ngày (`BR-03`) — để trống thì ẩn nhãn. */
  quota?: { remaining: number; limit: number } | null;
  /** Đang chờ hoặc đang nhận phản hồi: khóa ô nhập, hiện nút Dừng (`BR-08`). */
  streaming?: boolean;
  /** Bấm *Dừng phản hồi* (`TD.03`). Để trống thì ẩn nút. */
  onStop?: () => void;
}

const MIN_LEN = 5;
const MAX_LEN = 1000;
const TOO_SHORT_MSG =
  'Câu hỏi quá ngắn (tối thiểu 5 ký tự). Vui lòng nhập đầy đủ nội dung câu hỏi.';

/** Khung hội thoại Trợ giảng AI (RAG) — SCR-03 */
export function TutorChatPanel({
  sessionTitle,
  messages,
  onSend,
  pdfSplit,
  onTogglePdfSplit,
  onCitationClick,
  quota,
  streaming = false,
  onStop,
}: Props) {
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: 'end' });
  }, [messages.length]);

  const trimmed = draft.trim();
  const len = trimmed.length;
  const tooShort = len > 0 && len < MIN_LEN;
  const tooLong = len > MAX_LEN;
  // `BR-08`: mỗi sinh viên chỉ một luồng đang truyền, nên đang truyền thì khóa
  // gửi. `E-TR-02`: hết lượt thì khóa luôn ô nhập.
  const hetLuot = quota != null && quota.remaining <= 0;
  const canSend = len >= MIN_LEN && len <= MAX_LEN && !streaming && !hetLuot;

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (!canSend) return;
    onSend(trimmed);
    setDraft('');
  };

  return (
    <section
      aria-label="Hội thoại Trợ giảng AI"
      className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-hust-subtle bg-white shadow-[0_1px_3px_rgba(0,0,0,0.04)]"
    >
      <header className="flex h-[52px] shrink-0 items-center gap-4 border-b border-hust-subtle px-5">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <img src={activeDot} alt="" className="size-2" />
          <h2 className="min-w-0 flex-1 truncate text-sm font-semibold leading-5 text-hust-ink">{sessionTitle}</h2>
        </div>
        <div className="flex items-center gap-3">
          {quota && (
            <span
              className={`text-xs font-medium leading-[18px] ${
                quota.remaining <= 0 ? 'text-hust-error' : 'text-hust-secondary'
              }`}
            >
              Còn {quota.remaining}/{quota.limit} lượt
            </span>
          )}
          {onTogglePdfSplit && (
            <button
              type="button"
              aria-pressed={pdfSplit}
              onClick={onTogglePdfSplit}
              className={`flex h-7 items-center rounded border border-hust-subtle px-2.5 text-xs font-medium leading-[18px] text-hust-action outline-none focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.15)] ${
                pdfSplit ? 'bg-hust-support' : 'bg-white hover:bg-hust-support'
              }`}
            >
              Mở rộng 2 cột trích dẫn PDF
            </button>
          )}
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-5" role="log" aria-live="polite">
        {messages.map((m) =>
          m.role === 'student' ? (
            <div key={m.id} className="flex justify-end">
              <p className="w-[500px] max-w-full break-words rounded-lg border border-hust-subtle bg-white px-3.5 py-3 text-[13px] leading-5 text-hust-ink">
                {m.text}
              </p>
            </div>
          ) : (
            <article
              key={m.id}
              className="flex flex-col gap-3 rounded-lg border border-hust-subtle bg-hust-page p-4"
            >
              <div className="flex h-4 items-center gap-[7px]">
                <img src={botIcon} alt="" className="size-3.5" />
                <span className="min-w-0 flex-1 truncate text-[11px] font-semibold leading-4 text-hust-placeholder">
                  AI Tutor{m.sourceDoc ? ` • Dựa trên ${m.sourceDoc}` : ''}
                </span>
                {m.badge && (
                  <span className="shrink-0 rounded border border-hust-line bg-white px-1.5 py-px text-[10px] font-semibold leading-4 text-hust-action">
                    {m.badge}
                  </span>
                )}
              </div>

              {m.notice ? (
                // E-TR-03 là câu trả lời ĐÚNG của hệ thống (ngoài phạm vi tài
                // liệu), không phải sự cố — nên để màu trung tính. Chỉ
                // E-TR-02 / E-TR-05 mới tô màu lỗi.
                <p
                  role={m.notice.kind === 'error' ? 'alert' : undefined}
                  className={`rounded-md border px-3 py-2.5 text-[13px] leading-5 ${
                    m.notice.kind === 'error'
                      ? 'border-hust-error bg-white text-hust-error'
                      : 'border-hust-line bg-white text-hust-secondary'
                  }`}
                >
                  {m.notice.message}
                </p>
              ) : (
                <p className="whitespace-pre-wrap text-[13px] leading-5 text-hust-ink">
                  {m.text}
                  {m.streaming && (
                    <span
                      aria-hidden
                      className="ml-0.5 inline-block h-3.5 w-[2px] animate-pulse bg-hust-action align-text-bottom"
                    />
                  )}
                </p>
              )}

              {m.streaming && !m.text && (
                <p className="text-[12px] leading-5 text-hust-placeholder">Trợ giảng đang đọc tài liệu của lớp…</p>
              )}

              {m.citations?.length
                ? m.citations.map((c) => (
                    <button
                      key={`${c.materialId}-${c.pageNumber}`}
                      type="button"
                      onClick={() => onCitationClick?.(m)}
                      className="flex h-6 w-fit items-center gap-1.5 rounded border border-hust-line bg-white px-2 py-[3px] text-[11px] font-medium leading-4 text-hust-action outline-none hover:bg-hust-support focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.15)]"
                    >
                      <img src={pinIcon} alt="" className="size-3" />
                      Nguồn: {c.label}
                    </button>
                  ))
                : m.citation && (
                    <button
                      type="button"
                      onClick={() => onCitationClick?.(m)}
                      className="flex h-6 w-fit items-center gap-1.5 rounded border border-hust-line bg-white px-2 py-[3px] text-[11px] font-medium leading-4 text-hust-action outline-none hover:bg-hust-support focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.15)]"
                    >
                      <img src={pinIcon} alt="" className="size-3" />
                      Nguồn: {m.citation}
                    </button>
                  )}
            </article>
          ),
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={submit} className="flex shrink-0 flex-col gap-1.5 border-t border-hust-subtle px-5 py-4">
        <div
          className={`flex h-12 items-center gap-3.5 rounded-md border bg-hust-page pl-3.5 pr-2 ${
            tooLong ? 'border-hust-error' : 'border-hust-line focus-within:border-hust-action'
          }`}
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            disabled={streaming || hetLuot}
            aria-label="Câu hỏi cho AI"
            aria-invalid={tooShort || tooLong}
            placeholder={
              hetLuot
                ? 'Đã hết lượt hỏi hôm nay'
                : streaming
                  ? 'Trợ giảng đang trả lời…'
                  : 'Hỏi AI về bài giảng, thuật toán hoặc công thức trong chương này...'
            }
            className="min-w-0 flex-1 bg-transparent text-[13px] leading-5 text-hust-ink outline-none placeholder:text-hust-placeholder disabled:cursor-not-allowed"
          />
          {streaming && onStop ? (
            <button
              type="button"
              onClick={onStop}
              className="flex h-8 shrink-0 items-center rounded border border-hust-line bg-white px-2.5 text-xs font-medium leading-5 text-hust-action outline-none hover:bg-hust-support focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.15)]"
            >
              Dừng phản hồi
            </button>
          ) : (
            <button
              type="submit"
              disabled={!canSend}
              aria-label="Gửi câu hỏi"
              className="flex size-8 shrink-0 items-center justify-center rounded bg-hust-action outline-none hover:opacity-90 focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.25)] disabled:opacity-40"
            >
              <img src={sendIcon} alt="" className="size-[17px]" />
            </button>
          )}
        </div>
        {/* Bộ đếm ký tự: chỉ hiện khi đã qua nửa hạn mức, để không nhiễu lúc gõ ngắn. */}
        {len > MAX_LEN / 2 && !tooLong && (
          <p className="self-end text-[11px] leading-4 text-hust-secondary">{len}/1.000</p>
        )}
        {(tooShort || tooLong) && (
          <p role="alert" className="text-[11px] leading-4 text-hust-error">
            {tooLong ? `${errorMessage('E-TR-01')} (${len}/1.000)` : TOO_SHORT_MSG}
          </p>
        )}
        {hetLuot && (
          <p role="alert" className="text-[11px] leading-4 text-hust-error">
            {errorMessage('E-TR-02')}
          </p>
        )}
      </form>
    </section>
  );
}
