import { ApiError, NETWORK_ERROR_CODE, apiUrl, request, requestBlob } from './client';
import { getToken } from './session';

/**
 * FC.TGAR.HDS — Trợ giảng ảo RAG, hỏi đáp dạng luồng.
 *
 * Tách khỏi `request` của `client.ts` vì phản hồi ở đây KHÔNG phải JSON mà là
 * một luồng SSE chảy dần. Gom hết rồi mới trả là xoá sạch ý nghĩa của mốc "chữ
 * đầu tiên trong 2 giây" (`BR-08`) — đó là lý do cả tầng này tồn tại.
 *
 * Dùng `fetch` + đọc thân phản hồi theo mảnh, KHÔNG dùng `EventSource`:
 * `EventSource` chỉ gửi được `GET` và không gắn được header `Authorization`,
 * nên không mang được mã phiên lẫn câu hỏi.
 */

/** Hạn mức lượt hỏi trong ngày — nhãn `Còn X/50 lượt` của `SCR-TR-01`. */
export interface TutorQuota {
  remaining: number;
  limit: number;
}

/** Thẻ trích dẫn `[Tên tài liệu.pdf, trang X]` dưới bong bóng câu trả lời. */
export interface TutorCitation {
  materialId: string;
  fileName: string;
  pageNumber: number;
  /** Nhãn hiện trên thẻ, đã ghép sẵn tên tệp và số trang. */
  label: string;
  /**
   * Nguyên văn đoạn tài liệu đã dùng để trả lời.
   *
   * `BR-06` yêu cầu thẻ trích dẫn cũ vẫn đọc được sau khi giảng viên thay hoặc
   * gỡ tài liệu, nên nội dung được chụp lại tại thời điểm trả lời.
   */
  quotedText: string;
}

/** Chế độ sư phạm (`BR-05`) — quyết định huy hiệu hiện trên câu trả lời. */
export type PedagogyMode = 'theory' | 'socratic';

/**
 * Các mốc trong một lượt hỏi. Giao diện gắn hàm vào mốc nào nó cần.
 *
 * Thứ tự bảo đảm: `onSession` luôn trước; sau đó HOẶC
 * `onMode → onDelta* → onCitations` (trong phạm vi), HOẶC `onRefusal`
 * (ngoài phạm vi), HOẶC `onError`. `onRefusal` và `onError` KHÔNG bao giờ tới
 * sau `onDelta` đầu tiên — máy chủ chốt phán quyết trước khi phát chữ, nên
 * giao diện không phải xoá chữ đã hiện.
 */
export interface AskHandlers {
  /** Mở phiên và cho biết số lượt còn lại sau khi đã tạm giữ 01 lượt. */
  onSession?(data: { sessionId: string; messageId: string; remaining: number }): void;
  /** Chế độ sư phạm đã chọn, kèm huy hiệu để hiện ngay. */
  onMode?(data: { mode: PedagogyMode; badge: string; topSimilarity: number }): void;
  /** Một mảnh văn bản mới — nối thêm vào bong bóng đang hiện. */
  onDelta?(text: string): void;
  /** Hết luồng, đính thẻ trích dẫn (`CB.05`). */
  onCitations?(citations: TutorCitation[]): void;
  /** Ngoài phạm vi tài liệu lớp (`E-TR-03`) — lượt hỏi được hoàn lại. */
  onRefusal?(data: { code: string; message: string; tier: 1 | 2 }): void;
  /** Hết hạn mức (`E-TR-02`) hoặc lỗi/quá hạn dịch vụ (`E-TR-05`). */
  onError?(data: { code: string; message: string }): void;
  /** Số lượt còn lại sau khi được hoàn trả. */
  onQuota?(data: { remaining: number; refunded: boolean }): void;
}

export function fetchQuota(classId: string): Promise<TutorQuota> {
  return request<TutorQuota>(`/tutor/classes/${classId}/quota`);
}

export interface RestoredCitation {
  materialId: string | null;
  fileName: string;
  pageNumber: number;
  label: string;
  quotedText?: string;
}

export interface RestoredMessageItem {
  messageId: string;
  question: string;
  answer: string;
  askedAt: string;
  citations: RestoredCitation[];
}

export interface RestoredSessionMessages {
  messages: RestoredMessageItem[];
}

/**
 * Khôi phục danh sách câu hỏi & câu trả lời của phiên hiện tại sau khi F5.
 * `GET /tutor/classes/:classId/sessions/:sessionId/messages`
 */
export function fetchSessionMessages(
  classId: string,
  sessionId: string,
): Promise<RestoredSessionMessages> {
  return request<RestoredSessionMessages>(
    `/tutor/classes/${classId}/sessions/${sessionId}/messages`,
  );
}

/**
 * `FC.TGAR.TDP` — mở tệp PDF gốc từ một thẻ trích dẫn cho trình xem đối chiếu 2 cột (`SCR-TR-02`).
 *
 * - `200`: trả về `{ blob, fileName }` (`Content-Type: application/pdf`).
 * - `410` kèm `{ code: 'E-TR-06' }`: tài liệu gốc đã bị giảng viên gỡ hoặc thay bằng phiên bản mới (`NL.01`).
 * - `403`: truy cập trái phép tài liệu của lớp khác (`NL.03`).
 * - `E-SYS-NETWORK`: lỗi mạng lúc tải PDF (`NL.02`).
 */
export function fetchCitationDocument(
  classId: string,
  materialId: string,
): Promise<{ blob: Blob; fileName: string }> {
  return requestBlob(`/tutor/classes/${classId}/materials/${materialId}/view`);
}

/**
 * Đặt câu hỏi và nhận câu trả lời theo luồng.
 *
 * Trả về một hàm **dừng**. Gọi nó khi sinh viên bấm *Dừng phản hồi*, rời màn
 * hình, hoặc gửi câu hỏi khác (`TD.03`): nó hủy yêu cầu, và việc hủy truyền
 * ngược tới dịch vụ AI để tiến trình sinh dừng thật chứ không chỉ dừng ở màn
 * hình. Lượt hỏi vẫn tính nếu đã có chữ, được hoàn nếu chưa — máy chủ quyết.
 *
 * Độ dài câu hỏi `5`–`1.000` ký tự (`BR.HDS.01`) do máy chủ kiểm; giao diện nên
 * khoá nút Gửi trước đó để sinh viên không phải chờ một vòng gọi mới biết sai.
 */
export function ask(
  classId: string,
  payload: { question: string; sessionId?: string },
  handlers: AskHandlers,
): () => void {
  const controller = new AbortController();

  void (async () => {
    let response: Response;
    try {
      response = await fetch(
        apiUrl(`/tutor/classes/${classId}/ask`),
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'text/event-stream',
            ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
        },
      );
    } catch {
      // Người dùng tự hủy thì không phải lỗi — đừng hiện thông báo đỏ cho một
      // hành động họ vừa chủ động làm.
      if (!controller.signal.aborted) {
        handlers.onError?.({
          code: NETWORK_ERROR_CODE,
          message: 'Không kết nối được tới máy chủ. Kiểm tra lại đường truyền rồi thử lại.',
        });
      }
      return;
    }

    // Lỗi trước khi luồng mở (chưa đủ quyền, lớp tắt Trợ giảng, câu hỏi sai độ
    // dài): thân phản hồi là JSON thường, không phải SSE.
    if (!response.ok || !response.body) {
      let code = `E-SYS-${response.status}`;
      let message = 'Hệ thống đang gặp sự cố. Vui lòng thử lại sau.';
      try {
        const body = (await response.json()) as { code?: string; message?: string };
        code = body.code ?? code;
        message = body.message ?? message;
      } catch {
        // Phản hồi không phải JSON — giữ câu chung ở trên.
      }
      handlers.onError?.({ code, message });
      return;
    }

    try {
      for await (const event of readEvents(response.body, controller.signal)) {
        dispatch(event, handlers);
      }
    } catch {
      if (!controller.signal.aborted) {
        handlers.onError?.({
          code: NETWORK_ERROR_CODE,
          message: 'Luồng phản hồi bị ngắt. Vui lòng bấm Thử lại.',
        });
      }
    }
  })();

  return () => controller.abort();
}

interface SseEvent {
  name: string;
  data: unknown;
}

/**
 * Bóc luồng byte thành từng sự kiện SSE.
 *
 * Một sự kiện kết thúc bằng dòng trống, nhưng một mảnh byte có thể cắt ngang
 * giữa sự kiện — nên phải giữ phần dư lại chờ mảnh sau. Cắt theo mảnh mạng là
 * lỗi kinh điển: chạy đúng lúc thử trong máy (mảnh nhỏ, rơi đúng mép) rồi sai
 * khi mạng thật gộp nhiều sự kiện vào một mảnh.
 */
async function* readEvents(
  body: ReadableStream<Uint8Array>,
  signal: AbortSignal,
): AsyncGenerator<SseEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (signal.aborted) break;

      buffer += decoder.decode(value, { stream: true });

      let split = buffer.indexOf('\n\n');
      while (split !== -1) {
        const block = buffer.slice(0, split);
        buffer = buffer.slice(split + 2);
        const parsed = parseBlock(block);
        if (parsed) yield parsed;
        split = buffer.indexOf('\n\n');
      }
    }
  } finally {
    reader.releaseLock();
  }
}

function parseBlock(block: string): SseEvent | null {
  let name = 'message';
  const dataLines: string[] = [];

  for (const line of block.split('\n')) {
    if (line.startsWith('event: ')) name = line.slice(7).trim();
    else if (line.startsWith('data: ')) dataLines.push(line.slice(6));
  }

  if (dataLines.length === 0) return null;
  try {
    return { name, data: JSON.parse(dataLines.join('\n')) };
  } catch {
    // Khối méo (bị cắt dở ở cuối luồng) — bỏ qua, đừng để một khối hỏng làm
    // mất cả câu trả lời đã nhận được.
    return null;
  }
}

function dispatch(event: SseEvent, handlers: AskHandlers): void {
  switch (event.name) {
    case 'session':
      handlers.onSession?.(event.data as Parameters<NonNullable<AskHandlers['onSession']>>[0]);
      break;
    case 'mode':
      handlers.onMode?.(event.data as Parameters<NonNullable<AskHandlers['onMode']>>[0]);
      break;
    case 'delta':
      handlers.onDelta?.(event.data as string);
      break;
    case 'citations':
      handlers.onCitations?.(event.data as TutorCitation[]);
      break;
    case 'refusal':
      handlers.onRefusal?.(event.data as Parameters<NonNullable<AskHandlers['onRefusal']>>[0]);
      break;
    case 'error':
      handlers.onError?.(event.data as Parameters<NonNullable<AskHandlers['onError']>>[0]);
      break;
    case 'quota':
      handlers.onQuota?.(event.data as Parameters<NonNullable<AskHandlers['onQuota']>>[0]);
      break;
    default:
      // Sự kiện lạ từ máy chủ mới hơn giao diện — bỏ qua, không làm sập luồng.
      break;
  }
}

export { ApiError };
