import { clearSession, getToken } from './session';

/**
 * Lớp gọi backend dùng chung.
 *
 * Mọi lỗi thoát ra khỏi đây đều là `ApiError` mang `code` theo danh mục đặc tả
 * (`E-AU-01`, `E-AU-05`, ...), nên các màn hình chỉ cần `errorMessage(code)` là
 * ra đúng câu chữ tài liệu — không nơi nào tự chế câu thông báo.
 */

const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000').replace(/\/$/, '');

/** Hình dạng thân phản hồi lỗi mà `AppExceptionFilter` của backend luôn trả về. */
interface ErrorBody {
  code: string;
  message: string;
  field?: string;
}

export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
    /** Tên ô nhập cần bôi đỏ, nếu lỗi gắn với một ô cụ thể. */
    readonly field?: string,
    /** Dữ liệu bổ sung đi kèm phản hồi lỗi (vd: `recommendedHoursPerWeek`, `jobId`). */
    readonly data?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Mã dùng khi không nối được tới máy chủ — không phải lỗi nghiệp vụ nên để tiền tố riêng. */
export const NETWORK_ERROR_CODE = 'E-SYS-NETWORK';

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  /**
   * Thân yêu cầu. `FormData` được gửi nguyên dạng để tải tệp lên
   * (`FC.LMSC.TLH`); mọi thứ khác chuyển thành JSON.
   */
  body?: unknown;
  /** Gắn mã phiên vào yêu cầu. Tắt cho đăng nhập — lúc đó chưa có mã. */
  auth?: boolean;
  query?: Record<string, string | number | undefined>;
}

/**
 * Địa chỉ đầy đủ của một tuyến API.
 *
 * Xuất ra để tầng gọi luồng SSE (`tutor.ts`) dùng CHUNG một nguồn địa chỉ:
 * mỗi chỗ tự đọc biến môi trường là mỗi chỗ có thể gõ sai tên biến, và lỗi đó
 * chỉ lộ ra khi đổi môi trường triển khai.
 */
export function apiUrl(path: string): string {
  return BASE_URL + '/api' + path;
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = true, query } = options;

  const token = auth ? getToken() : null;
  const isForm = body instanceof FormData;
  const headers: Record<string, string> = {};
  // KHÔNG tự đặt `Content-Type` cho `FormData`: trình duyệt phải tự sinh header
  // kèm chuỗi phân cách (`boundary`), đặt tay vào là máy chủ không bóc được tệp.
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(apiUrl(path) + buildQuery(query), {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
  } catch {
    // Mất mạng, máy chủ chưa chạy, CORS chặn — chưa từng tới được nghiệp vụ.
    throw new ApiError(
      NETWORK_ERROR_CODE,
      'Không kết nối được tới máy chủ. Kiểm tra lại đường truyền rồi thử lại.',
      0,
    );
  }

  if (response.ok) {
    // 204 không có thân phản hồi (đăng xuất) — đọc JSON sẽ ném lỗi.
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  }

  const error = await toApiError(response);

  // Mã phiên đã gửi mà vẫn bị từ chối nghĩa là phiên hết hiệu lực hoặc bị thu
  // hồi (Quản trị viên khóa tài khoản, đặt lại mật khẩu, đăng nhập nơi khác).
  // Dọn mã cũ đi để lần sau không gửi lại một thứ chắc chắn vô hiệu.
  //
  // CHỈ dọn khi yêu cầu CÓ mang mã phiên: 401 lúc đăng nhập là sai mật khẩu
  // (`E-AU-01`), không liên quan gì tới phiên.
  if (response.status === 401 && token) {
    clearSession();
  }

  throw error;
}

/**
 * Tải một tệp về dưới dạng `Blob` — `FC.LMSC.TLH.06`.
 *
 * Tách khỏi `request` vì phản hồi ở đây KHÔNG phải JSON. Vẫn đi qua cùng cách
 * xử lý lỗi: tệp chảy qua máy chủ chứ không qua đường dẫn có chữ ký tạm, nên
 * mọi lần tải đều có thể bị từ chối bằng mã nghiệp vụ (`E-LM-07`) và giao diện
 * phải hiển thị đúng câu thông báo đó.
 */
export async function requestBlob(path: string): Promise<{ blob: Blob; fileName: string }> {
  const token = getToken();

  let response: Response;
  try {
    response = await fetch(apiUrl(path), {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  } catch {
    throw new ApiError(
      NETWORK_ERROR_CODE,
      'Không kết nối được tới máy chủ. Kiểm tra lại đường truyền rồi thử lại.',
      0,
    );
  }

  if (!response.ok) {
    if (response.status === 401 && token) clearSession();
    throw await toApiError(response);
  }

  return { blob: await response.blob(), fileName: fileNameOf(response) };
}

/**
 * Lấy tên tệp từ header `Content-Disposition`.
 *
 * Máy chủ gửi tên theo RFC 5987 (`filename*=UTF-8''...`) vì tên tệp có dấu
 * tiếng Việt. Không đọc được thì trả tên trống để bên gọi tự đặt — thà đặt tên
 * khác còn hơn lưu ra tệp mang chuỗi hỏng.
 */
function fileNameOf(response: Response): string {
  const header = response.headers.get('Content-Disposition') ?? '';
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(header);
  if (encoded) {
    try {
      return decodeURIComponent(encoded[1]);
    } catch {
      return '';
    }
  }
  const plain = /filename="?([^";]+)"?/i.exec(header);
  return plain ? plain[1] : '';
}

async function toApiError(response: Response): Promise<ApiError> {
  try {
    const body = (await response.json()) as Partial<ErrorBody> & Record<string, unknown>;
    if (typeof body.code === 'string') {
      return new ApiError(body.code, body.message ?? '', response.status, body.field, body);
    }
  } catch {
    // Thân phản hồi không phải JSON — rơi xuống nhánh dưới.
  }
  return new ApiError('E-SYS-500', 'Hệ thống đang gặp sự cố. Vui lòng thử lại sau.', response.status);
}

function buildQuery(query?: Record<string, string | number | undefined>): string {
  if (!query) return '';
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    // Bỏ trống một bộ lọc nghĩa là *Tất cả* — không gửi tham số đó lên.
    if (value !== undefined && value !== '') params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `?${text}` : '';
}
