import { useEffect, useRef, useState, type FormEvent } from 'react';
import { dedupeCitations, type ChatCitation } from '@/components/tutor/TutorChatPanel';
import { PdfCitationViewer } from '@/components/tutor/PdfCitationViewer';
import { TutorMarkdownContent } from '@/components/tutor/TutorMarkdownContent';
import type { TutorChat } from '@/lib/useTutorChat';
import pdfIcon from '@/assets/tutor/pdf1.svg';
import sendIcon from '@/assets/tutor/send.svg';
import botIcon from '@/assets/tutor/bot.svg';
import { errorMessage } from '@/api/errors';

export interface DualPaneCitationWorkspaceProps {
  classId?: string;
  courseCode: string;
  courseName: string;
  sessionTitle: string;
  userName: string;
  chat: TutorChat;
  activeCitation: ChatCitation | null;
  onSelectCitation?: (citation: ChatCitation) => void;
  onBackToCourse: () => void;
  prefillQuestion?: { text: string; nonce: number } | null;
  onAskAboutPage?: (prefill: string) => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0 || !parts[0]) return 'TP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * SCR-TR-02 — Dual-Pane Citation & PDF Viewer (Figma node 10:438).
 *
 * Màn hình đối chiếu chuyên dụng toàn khổ (1440 x 960 px):
 * - Thanh điều hướng toàn cục (56px) với nút "← Quay lại môn học", ngữ cảnh môn và hạn mức câu hỏi.
 * - Cột trái (792px): Khung hội thoại AI tinh gọn với câu hỏi của sinh viên và câu trả lời AI kèm thẻ trích dẫn đang chọn.
 * - Cột phải (648px): Trình xem PDF tương tác (toolbar, phóng to/thu nhỏ, chuyển trang, tô sáng đoạn trích dẫn).
 */
export function DualPaneCitationWorkspace({
  classId,
  courseCode,
  courseName,
  sessionTitle,
  userName,
  chat,
  activeCitation,
  onSelectCitation,
  onBackToCourse,
  prefillQuestion,
  onAskAboutPage,
}: DualPaneCitationWorkspaceProps) {
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: 'end' });
  }, [chat.messages.length]);

  useEffect(() => {
    if (prefillQuestion?.text) {
      setDraft(prefillQuestion.text);
      inputRef.current?.focus();
    }
  }, [prefillQuestion?.nonce, prefillQuestion?.text]);

  const trimmed = draft.trim();
  const len = trimmed.length;
  const hetLuot = chat.quota != null && chat.quota.remaining <= 0;
  const canSend = len >= 5 && len <= 1000 && !chat.streaming && !hetLuot;

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (!canSend) return;
    chat.send(trimmed);
    setDraft('');
  };

  const remaining = chat.quota?.remaining ?? 50;
  const limit = chat.quota?.limit ?? 50;

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-hust-page font-sans" data-node-id="10:438">
      {/* 1. Global Navigation (Figma node 10:439, h-56px) */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-hust-subtle bg-white px-8">
        <div className="flex items-center gap-5">
          <div className="flex items-center gap-2">
            <div className="size-4 rounded-[2px] bg-hust-action" />
            <span className="text-sm font-semibold text-hust-ink">AI Learning Platform</span>
          </div>
          <div className="h-4 w-px bg-hust-subtle" />
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToCourse}
              className="flex h-8 items-center gap-1.5 rounded-md border border-hust-subtle bg-white px-2.5 text-xs font-medium text-hust-ink outline-none hover:bg-hust-support focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.15)]"
            >
              <svg className="size-3.5" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M8.5 3.5L5 7L8.5 10.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Quay lại môn học
            </button>
            <span className="text-xs text-hust-placeholder">
              {courseCode}: {courseName}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex h-[30px] items-center rounded-md border border-hust-subtle bg-hust-support px-2.5">
            <span className="text-xs font-semibold text-hust-ink">
              Hạn mức hôm nay: {remaining}/{limit} câu
            </span>
          </div>
          <div className="flex size-8 items-center justify-center rounded-full bg-hust-subtle text-[11px] font-semibold text-hust-secondary">
            {getInitials(userName)}
          </div>
        </div>
      </header>

      {/* 2. Dual-Pane Citation Workspace (Figma node 10:454, h-[calc(100vh-56px)]) */}
      <main className="mx-auto flex h-[calc(100vh-56px)] w-full max-w-[1440px] flex-1 overflow-hidden">
        {/* Cột trái: Compact Chat Panel (792px, node 10:455) */}
        <section
          aria-label="Luồng hội thoại đối chiếu"
          className="flex w-full flex-col border-r border-hust-subtle bg-hust-page pb-6 lg:w-[55%] xl:w-[792px] lg:shrink-0"
        >
          {/* Header ngữ cảnh cuộc trò chuyện (52px, node 10:456) */}
          <div className="flex h-[52px] shrink-0 items-center justify-between border-b border-hust-subtle bg-white px-6">
            <h1 className="truncate text-sm font-semibold text-hust-ink">{sessionTitle}</h1>
            <span className="text-xs text-hust-secondary">Đang mở tài liệu đối chiếu</span>
          </div>

          {/* Dòng sự kiện hội thoại (node 10:457) */}
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-6" role="log" aria-live="polite">
            {chat.messages.length === 0 ? (
              <div className="m-auto flex max-w-[480px] flex-col items-center gap-2 text-center">
                <div className="flex size-10 items-center justify-center rounded-full bg-hust-support">
                  <img src={botIcon} alt="" className="size-5" />
                </div>
                <p className="text-sm font-semibold text-hust-ink">Trợ giảng AI sẵn sàng đối chiếu</p>
                <p className="text-xs leading-5 text-hust-secondary">
                  Đặt câu hỏi về nội dung học phần để nhận câu trả lời đối chiếu trực tiếp với trang tài liệu tương ứng bên phải.
                </p>
              </div>
            ) : (
              chat.messages.map((m) =>
                m.role === 'student' ? (
                  <div key={m.id} className="flex justify-end">
                    <div className="max-w-[600px] rounded-bl-xl rounded-br-[2px] rounded-tl-xl rounded-tr-xl bg-hust-action px-4 py-3 text-sm leading-5 text-white">
                      {m.text}
                    </div>
                  </div>
                ) : (
                  <article
                    key={m.id}
                    className="flex w-full flex-col gap-3 rounded-bl-[2px] rounded-br-xl rounded-tl-xl rounded-tr-xl border border-hust-subtle bg-white p-[18px] shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
                  >
                    {m.badge && (
                      <div className="w-fit rounded border border-hust-subtle bg-hust-support px-1.5 py-0.5 text-[11px] font-semibold text-hust-ink">
                        {m.badge}
                      </div>
                    )}
                    <TutorMarkdownContent
                      text={m.text}
                      streaming={m.streaming}
                      citations={m.citations}
                      onCitationClick={(c: ChatCitation) => onSelectCitation?.(c)}
                      className="text-sm leading-[22px]"
                    />

                    {/* Thẻ trích dẫn tập trung (Focused citation • node 10:472) */}
                    {dedupeCitations(m.citations?.length ? m.citations : activeCitation ? [activeCitation] : []).map((c) => {
                      const isFocused =
                        activeCitation?.materialId === c.materialId && activeCitation?.pageNumber === c.pageNumber;
                      return (
                        <div
                          key={`${c.materialId}-${c.pageNumber}`}
                          onClick={() => onSelectCitation?.(c)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onSelectCitation?.(c);
                            }
                          }}
                          className={`flex cursor-pointer flex-col gap-2 rounded-md border-2 bg-white p-3 shadow-[0_2px_6px_rgba(0,0,0,0.06)] transition-colors outline-none focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.15)] ${
                            isFocused ? 'border-hust-action' : 'border-hust-subtle hover:border-hust-secondary'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <img src={pdfIcon} alt="" className="size-4 shrink-0" />
                            <span className="flex-1 truncate text-xs font-semibold text-hust-action">
                              {c.fileName}
                            </span>
                            <span className="text-xs text-hust-secondary">Trang {c.pageNumber}</span>
                          </div>
                          {isFocused && (
                            <p className="text-[11px] font-bold text-hust-action">
                              ● Đang hiển thị ở trang {c.pageNumber}
                            </p>
                          )}
                          {c.quotedText && (
                            <p className="line-clamp-2 text-xs leading-[18px] text-hust-secondary">
                              {c.quotedText}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </article>
                ),
              )
            )}
            <div ref={endRef} />
          </div>

          {/* Khung nhập câu hỏi tinh gọn cố định ở đáy (node 10:458) */}
          <form onSubmit={submit} className="shrink-0 px-6 pt-2">
            <div className="flex h-12 items-center gap-3 rounded-lg border border-hust-line bg-white pl-3.5 pr-2 focus-within:border-hust-action">
              <input
                ref={inputRef}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                disabled={chat.streaming || hetLuot}
                placeholder={
                  hetLuot
                    ? 'Đã hết lượt hỏi hôm nay'
                    : chat.streaming
                      ? 'Trợ giảng đang phản hồi…'
                      : 'Hỏi trợ giảng AI về bài học, định lý hoặc bài tập...'
                }
                className="flex-1 bg-transparent text-[13px] text-hust-ink outline-none placeholder:text-hust-placeholder disabled:cursor-not-allowed"
              />
              {chat.streaming && chat.stop ? (
                <button
                  type="button"
                  onClick={chat.stop}
                  className="flex h-8 items-center rounded border border-hust-line bg-white px-2.5 text-xs font-medium text-hust-action hover:bg-hust-support"
                >
                  Dừng
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!canSend}
                  aria-label="Gửi câu hỏi"
                  className="flex size-8 shrink-0 items-center justify-center rounded-md bg-hust-action outline-none hover:opacity-90 disabled:opacity-40"
                >
                  <img src={sendIcon} alt="" className="size-4" />
                </button>
              )}
            </div>
            {hetLuot && (
              <p role="alert" className="mt-1 text-[11px] text-hust-error">
                {errorMessage('E-TR-02')}
              </p>
            )}
          </form>
        </section>

        {/* Cột phải: Trình xem PDF tích hợp (648px, node 10:459) */}
        <section
          aria-label="Trình xem tài liệu PDF đối chiếu"
          className="hidden h-full flex-1 flex-col overflow-hidden bg-hust-support lg:flex lg:w-[45%] xl:w-[648px]"
        >
          <PdfCitationViewer
            classId={classId}
            citation={activeCitation}
            onAskAboutPage={onAskAboutPage}
            onClose={onBackToCourse}
            className="flex h-full w-full flex-col border-none bg-transparent shadow-none"
          />
        </section>
      </main>
    </div>
  );
}
export default DualPaneCitationWorkspace;
