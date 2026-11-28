/**
 * Giữ mã phiên và thông tin người dùng ở phía trình duyệt.
 *
 * Ô *Ghi nhớ đăng nhập* trên `SCR-01` quyết định chỗ lưu: có tích thì
 * `localStorage` (đóng trình duyệt mở lại vẫn còn), không tích thì
 * `sessionStorage` (đóng tab là mất). Lưu cả hai nơi như nhau sẽ làm ô đó
 * thành vô nghĩa.
 *
 * Phiên vẫn do máy chủ quyết định còn hiệu lực hay không — mỗi yêu cầu đều tra
 * bản ghi phiên trong CSDL (`BR-06`, `BR-10`). Chỗ này chỉ là nơi cất mã, không
 * phải nguồn sự thật: Quản trị viên khóa tài khoản thì mã còn trong máy nhưng
 * lần gọi kế tiếp đã bị từ chối.
 */

const TOKEN_KEY = 'gr2.accessToken';
const USER_KEY = 'gr2.user';

export type UserRole = 'admin' | 'instructor' | 'student';

export interface SessionUser {
  id: string;
  fullName: string;
  loginCode: string;
  email: string;
  role: UserRole;
}

function stores(): Storage[] {
  return [localStorage, sessionStorage];
}

export function saveSession(token: string, user: SessionUser, remember: boolean): void {
  clearSession();
  const store = remember ? localStorage : sessionStorage;
  store.setItem(TOKEN_KEY, token);
  store.setItem(USER_KEY, JSON.stringify(user));
}

/**
 * Thay mã phiên nhưng GIỮ nguyên chỗ lưu đã chọn.
 *
 * Dùng sau khi kích hoạt tài khoản lần đầu: máy chủ ký lại mã vì phạm vi quyền
 * nằm trong chuỗi đã ký, không sửa tại chỗ được. Không thay thì mọi lời gọi
 * sau đó vẫn mang mã cũ đã hết hiệu lực.
 */
export function replaceToken(token: string): void {
  for (const store of stores()) {
    if (store.getItem(TOKEN_KEY) !== null) {
      store.setItem(TOKEN_KEY, token);
      return;
    }
  }
  sessionStorage.setItem(TOKEN_KEY, token);
}

export function getToken(): string | null {
  for (const store of stores()) {
    const token = store.getItem(TOKEN_KEY);
    if (token) return token;
  }
  return null;
}

export function getCurrentUser(): SessionUser | null {
  for (const store of stores()) {
    const raw = store.getItem(USER_KEY);
    if (!raw) continue;
    try {
      return JSON.parse(raw) as SessionUser;
    } catch {
      // Dữ liệu hỏng thì coi như chưa đăng nhập, và dọn luôn cho sạch.
      store.removeItem(USER_KEY);
    }
  }
  return null;
}

export function clearSession(): void {
  for (const store of stores()) {
    store.removeItem(TOKEN_KEY);
    store.removeItem(USER_KEY);
  }
}
