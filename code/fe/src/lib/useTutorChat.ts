import { useCallback, useEffect, useRef, useState } from 'react';
import { ask, fetchQuota, fetchSessionMessages, type TutorQuota } from '@/api/tutor';
import { pickPrimaryCitationDoc, type ChatMessage } from '@/components/tutor/TutorChatPanel';
import { apiErrorMessage } from '@/lib/errors';

const sessionKey = (cId: string) => `tgar-session:${cId}`;

function getSavedSessionId(cId: string): string | undefined {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(sessionKey(cId)) || undefined;
    }
  } catch {
    // Ignore storage access errors
  }
  return undefined;
}

function saveSessionId(cId: string, sId: string): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(sessionKey(cId), sId);
    }
  } catch {
    // Ignore storage access errors
  }
}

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
    const savedSessionId = getSavedSessionId(classId);
    sessionRef.current = savedSessionId;

    fetchQuota(classId)
      .then((q) => {
        if (!huy) setQuota(q);
      })
      .catch(() => {
        // Tab đang tắt (`E-LM-09`) hoặc mất mạng: không hiện nhãn hạn mức, và
        // KHÔNG chặn màn — khung hội thoại vẫn mở, lỗi thật sẽ hiện khi gửi.
        if (!huy) setQuota(null);
      });

    if (savedSessionId) {
      fetchSessionMessages(classId, savedSessionId)
        .then((data) => {
          if (huy || !data?.messages || data.messages.length === 0) return;
          const restored: ChatMessage[] = [];
          data.messages.forEach((item) => {
            restored.push({
              id: `q-${item.messageId}`,
              role: 'student',
              text: item.question,
            });
            const citations = (item.citations || []).map((c) => ({
              materialId: c.materialId ?? '',
              fileName: c.fileName,
              pageNumber: c.pageNumber,
              label: c.label || `${c.fileName}, trang ${c.pageNumber}`,
              quotedText: c.quotedText,
            }));
            const primary = pickPrimaryCitationDoc(item.answer, citations);
            restored.push({
              id: `a-${item.messageId}`,
              role: 'ai',
              text: item.answer,
              citations,
              sourceDoc: primary.fileName ?? citations[0]?.fileName,
              sourceDocId: primary.materialId ?? citations[0]?.materialId,
            });
          });
          setMessages(restored);
        })
        .catch(() => {
          // Phiên không tồn tại hoặc lỗi: xóa key để không bị nghẽn
          try {
            window.localStorage?.removeItem(sessionKey(classId));
          } catch {
            // Ignore
          }
        });
    }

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
            saveSessionId(classId, d.sessionId);
            setQuota((q) => (q ? { ...q, remaining: d.remaining } : q));
          },
          onMode: (d) => capNhat((m) => ({ ...m, badge: d.badge })),
          onDelta: (t) => capNhat((m) => ({ ...m, text: m.text + t })),
          onCitations: (cs) => {
            // Khử trùng lặp phòng thủ ở tầng FE theo cả (materialId, pageNumber) lẫn nhãn hiển thị
            // để không bao giờ vẽ 2 badge trích dẫn giống hệt nhau dưới cùng một câu trả lời.
            const seenKeys = new Set<string>();
            const seenLabels = new Set<string>();
            const unique = cs.filter((c) => {
              const key = `${c.materialId}:${c.pageNumber}`;
              const labelKey = (c.label || `${c.fileName}, trang ${c.pageNumber}`).trim();
              if (seenKeys.has(key) || seenLabels.has(labelKey)) return false;
              seenKeys.add(key);
              seenLabels.add(labelKey);
              return true;
            });
            capNhat((m) => {
              const primary = pickPrimaryCitationDoc(
                m.text,
                unique.map((c) => ({
                  materialId: c.materialId,
                  fileName: c.fileName,
                  pageNumber: c.pageNumber,
                  label: c.label,
                  quotedText: c.quotedText,
                })),
              );
              return {
                ...m,
                streaming: false,
                citations: unique.map((c) => ({
                  materialId: c.materialId,
                  fileName: c.fileName,
                  pageNumber: c.pageNumber,
                  label: c.label,
                  quotedText: c.quotedText,
                })),
                sourceDoc: primary.fileName ?? unique[0]?.fileName,
                sourceDocId: primary.materialId ?? unique[0]?.materialId,
              };
            });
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
