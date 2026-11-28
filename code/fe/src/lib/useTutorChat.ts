import { useCallback, useEffect, useRef, useState } from 'react';
import { ask, fetchQuota, type TutorQuota } from '@/api/tutor';
import type { ChatMessage } from '@/components/tutor/TutorChatPanel';
import { apiErrorMessage } from '@/lib/errors';

/**
 * FC.TGAR.HDS — trạng thái một phiên hỏi đáp Trợ giảng ảo.
 *
 * Gom toàn bộ phần khó của luồng SSE vào một chỗ để khung hiển thị
 * (`TutorChatPanel`) chỉ còn việc vẽ:
 *
 * * **Hạn mức luôn lấy từ máy chủ, không tự trừ.** Có ba nhánh được hoàn lượt
 *   (ngoài phạm vi, quá hạn, dừng trước khi có chữ) và một nhánh không được
 *   hoàn (dừng sau khi đã có chữ). Tự tính ở giao diện là sai ít nhất một
 *   nhánh — nên chỉ ghi lại con số máy chủ gửi về (`BR-03`, `BR.HDS.01`).
 *
 * * **Bong bóng trả lời tạo trước, điền dần.** Máy chủ bảo đảm `refusal`/
 *   `error` không bao giờ tới sau mảnh chữ đầu tiên, nên khi đã có chữ thì
 *   không phải xoá đi vẽ lại.
 *
 * * **Dừng được thật.** `ask` trả về hàm hủy; gọi nó thì việc hủy truyền ngược
 *   tới dịch vụ AI và tiến trình sinh dừng theo (`TD.03`). Hook tự gọi khi
 *   component bị tháo, nên rời tab giữa lúc đang trả lời không để lại một
 *   luồng chạy mồ côi.
 */
export interface TutorChat {
  messages: ChatMessage[];
  quota: TutorQuota | null;
  streaming: boolean;
  send: (question: string) => void;
  stop: () => void;
}

/** `BR-05`: một phiên là một mạch hội thoại; đổi lớp là đổi phiên. */
export function useTutorChat(classId: string): TutorChat {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [quota, setQuota] = useState<TutorQuota | null>(null);
  const [streaming, setStreaming] = useState(false);
  const sessionRef = useRef<string | undefined>(undefined);
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    let huy = false;
    setMessages([]);
    setQuota(null);
    sessionRef.current = undefined;
    fetchQuota(classId)
      .then((q) => {
        if (!huy) setQuota(q);
      })
      .catch(() => {
        // Tab đang tắt (`E-LM-09`) hoặc mất mạng: không hiện nhãn hạn mức, và
        // KHÔNG chặn màn — khung hội thoại vẫn mở, lỗi thật sẽ hiện khi gửi.
        if (!huy) setQuota(null);
      });
    return () => {
      huy = true;
    };
  }, [classId]);

  // Rời màn giữa lúc đang trả lời thì ngắt luồng, đừng để nó chạy tiếp.
  useEffect(() => () => stopRef.current?.(), []);

  const stop = useCallback(() => {
    stopRef.current?.();
    stopRef.current = null;
    setStreaming(false);
    setMessages((prev) =>
      prev.map((m) => (m.streaming ? { ...m, streaming: false } : m)),
    );
  }, []);

  const send = useCallback(
    (question: string) => {
      const idSinhVien = khoaMoi('sv');
      const idTraLoi = khoaMoi('ai');

      setMessages((prev) => [
        ...prev,
        { id: idSinhVien, role: 'student', text: question },
        { id: idTraLoi, role: 'ai', text: '', streaming: true },
      ]);
      setStreaming(true);

      const capNhat = (thay: (m: ChatMessage) => ChatMessage) =>
        setMessages((prev) => prev.map((m) => (m.id === idTraLoi ? thay(m) : m)));

      const ketThuc = () => {
        stopRef.current = null;
        setStreaming(false);
        capNhat((m) => ({ ...m, streaming: false }));
      };

      stopRef.current = ask(
        classId,
        { question, sessionId: sessionRef.current },
        {
          onSession: (d) => {
            // Lượt đầu của phiên: ghi lại mã phiên để các lượt sau cùng mạch.
            sessionRef.current = d.sessionId;
            setQuota((q) => (q ? { ...q, remaining: d.remaining } : q));
          },
          onMode: (d) => capNhat((m) => ({ ...m, badge: d.badge })),
          onDelta: (t) => capNhat((m) => ({ ...m, text: m.text + t })),
          onCitations: (cs) => {
            capNhat((m) => ({
              ...m,
              streaming: false,
              citations: cs.map((c) => ({
                materialId: c.materialId,
                fileName: c.fileName,
                pageNumber: c.pageNumber,
                label: c.label,
              })),
              sourceDoc: cs[0]?.fileName,
              sourceDocId: cs[0]?.materialId,
            }));
            ketThuc();
          },
          onRefusal: (d) => {
            capNhat((m) => ({
              ...m,
              streaming: false,
              notice: { kind: 'refusal', code: d.code, message: d.message },
            }));
            ketThuc();
          },
          onError: (d) => {
            capNhat((m) => ({
              ...m,
              streaming: false,
              notice: { kind: 'error', code: d.code, message: d.message },
            }));
            ketThuc();
          },
          onQuota: (d) => setQuota((q) => (q ? { ...q, remaining: d.remaining } : q)),
        },
      );
    },
    [classId],
  );

  return { messages, quota, streaming, send, stop };
}

function khoaMoi(tien: string): string {
  const rand =
    typeof crypto?.randomUUID === 'function' ? crypto.randomUUID() : String(Date.now());
  return `${tien}-${rand}`;
}

export { apiErrorMessage };
