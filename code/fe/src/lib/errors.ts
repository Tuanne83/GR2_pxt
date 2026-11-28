import { ApiError } from '@/api/client';
import { errorMessage, type AppErrorCode } from '@/api/errors';

/**
 * Bóc tách an toàn mã lỗi từ response Axios/Fetch hoặc Error object.
 * Hỗ trợ các cấu trúc:
 * - err.response.data.code (Axios / NestJS exception filter)
 * - err.data.code
 * - err.code (Custom error object hoặc app error)
 */
export function extractErrorCode(err: unknown, fallback: AppErrorCode = 'E-AU-01'): string {
  if (!err || typeof err !== 'object') return fallback;
  const anyErr = err as {
    response?: { data?: { code?: string } };
    data?: { code?: string };
    code?: string;
  };
  const code = anyErr.response?.data?.code ?? anyErr.data?.code ?? anyErr.code;
  return typeof code === 'string' && code.trim().length > 0 ? code : fallback;
}

/**
 * Câu thông báo để hiện cho người dùng.
 *
 * Ưu tiên `message` máy chủ trả về: có lỗi (như `E-LM-10`) đã được điền sẵn con
 * số giới hạn đang áp, tự viết lại sẽ mất con số đó. Mất kết nối cũng đi qua
 * đây vì `ApiError` đã mang sẵn câu tiếng Việt.
 */
export function apiErrorMessage(err: unknown, fallbackCode = 'E-SYS-500'): string {
  if (err instanceof ApiError && err.message.trim()) return err.message;
  return errorMessage(extractErrorCode(err, fallbackCode as AppErrorCode));
}
