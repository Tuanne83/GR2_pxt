import { request, requestBlob } from './client';

/**
 * FC.LMSC.TLH — kho tài liệu học phần, tab *Tài liệu học phần* của `SCR-03`.
 *
 * Ba điều dễ làm sai ở bên giao diện:
 *
 * 1. **Dùng `canManage` của danh sách**, đừng suy từ vai trò: quyền sửa chỉ
 *    thuộc giảng viên phụ trách CHÍNH lớp đó VÀ lớp còn *Đang hoạt động*.
 * 2. **Giới hạn dung lượng là động.** Quản trị viên đổi được (`FC.LMSC.CHH`), nên
 *    dùng `maxFileSizeMb` của danh sách để kiểm trước ở trình duyệt, đừng ghi
 *    cứng 50.
 * 3. **Thứ tự nhóm đã đúng sẵn.** Máy chủ sắp nhóm theo thứ tự chương và luôn
 *    đặt nhóm *Chưa gắn chương* ở cuối — dựng thẳng, đừng sắp lại.
 */

export type MaterialFileType = 'pdf' | 'docx' | 'txt';
export type MaterialStatus = 'active' | 'replaced' | 'removed';

/**
 * Tệp có hợp lệ để lập chỉ mục kho tri thức Trợ giảng hay không.
 *
 * `cho_lap_chi_muc` KHÔNG có nghĩa "đã lập chỉ mục xong" — việc gửi thật sang
 * phân hệ Trợ giảng thuộc `FC.TGAR.KTT`, làm ở nhịp sau. Nhãn hiển thị nên là
 * *Chờ lập chỉ mục* / *Không dùng được cho AI*.
 */
export type IndexingStatus = 'cho_lap_chi_muc' | 'khong_ap_dung';

/** `BR.TLH.02`: kho chỉ nhận ba định dạng này. */
export const MATERIAL_ACCEPT = '.pdf,.docx,.txt';
export const MATERIAL_TITLE_MAX = 200;

export interface Material {
  id: string;
  classId: string;
  topicId: string | null;
  topicCode: string | null;
  topicName: string | null;
  title: string;
  fileName: string;
  fileType: MaterialFileType;
  fileSizeMb: number;
  /** Rỗng với `.docx`, `.txt` và PDF không bóc tách được. */
  pageCount: number | null;
  /** Sai nghĩa là bản quét thuần ảnh — gắn nhãn *Không dùng được cho AI* (`NL.04`). */
  hasTextLayer: boolean;
  versionNo: number;
  previousVersionId: string | null;
  status: MaterialStatus;
  indexingStatus: IndexingStatus;
  uploadedByCode: string;
  uploadedByName: string;
  createdAt: string;
}

export interface MaterialGroup {
  /** Rỗng ở nhóm *Chưa gắn chương*, nhóm này luôn ở cuối danh sách. */
  topicId: string | null;
  topicCode: string | null;
  topicName: string;
  materials: Material[];
}

export interface TopicChoice {
  id: string;
  code: string;
  name: string;
}

export interface MaterialList {
  classId: string;
  classCode: string;
  className: string;
  /** Sai thì ẩn mọi nút tải lên, sửa, thay phiên bản, gỡ. */
  canManage: boolean;
  /** Giới hạn dung lượng đang áp, theo cấu hình hệ thống. */
  maxFileSizeMb: number;
  /** Công tắc Trợ giảng có hiệu lực cho lớp này — dùng để giải thích nhãn chỉ mục. */
  tutorEnabled: boolean;
  groups: MaterialGroup[];
  /** Chương *Đang dùng* của môn, cho hộp chọn trong hộp thoại tải lên. */
  topicChoices: TopicChoice[];
  totalActive: number;
}

/** Không phải thành viên lớp thì trả `E-LM-07`. */
export function listMaterials(classId: string): Promise<MaterialList> {
  return request<MaterialList>(`/academic/classes/${classId}/materials`);
}

export interface MaterialResult {
  message: string;
  material: Material;
}

/**
 * Tải lên tài liệu mới.
 *
 * Tệp sai định dạng, rỗng hoặc vượt dung lượng trả `E-LM-10` — câu thông báo đã
 * điền sẵn con số giới hạn đang áp, nên hiện nguyên văn `message` của lỗi.
 */
export function uploadMaterial(
  classId: string,
  input: { file: File; title: string; topicId?: string },
): Promise<MaterialResult> {
  const form = new FormData();
  form.append('file', input.file);
  form.append('title', input.title);
  if (input.topicId) form.append('topicId', input.topicId);

  return request<MaterialResult>(`/academic/classes/${classId}/materials`, {
    method: 'POST',
    body: form,
  });
}

/**
 * Thay tài liệu bằng phiên bản mới — `TD.02`.
 *
 * Tiêu đề và chương giữ nguyên theo bản cũ; muốn đổi thì gọi `updateMaterial`.
 * Bản cũ chuyển sang *Đã thay thế* và vẫn tra lại được, nên đừng xóa nó khỏi
 * danh sách ở phía giao diện — gọi lại `listMaterials` là ra đúng trạng thái.
 */
export function replaceMaterialVersion(
  materialId: string,
  file: File,
): Promise<MaterialResult> {
  const form = new FormData();
  form.append('file', file);

  return request<MaterialResult>(`/academic/materials/${materialId}/versions`, {
    method: 'POST',
    body: form,
  });
}

/**
 * Sửa tiêu đề hoặc chương liên quan — `TD.03`. Không tạo phiên bản mới.
 *
 * Truyền `topicId: ''` để **bỏ gắn chương**; bỏ hẳn trường đi thì giữ nguyên
 * chương đang gắn. Hai ý đó khác nhau nên đừng gửi `undefined` khi muốn bỏ gắn.
 */
export function updateMaterial(
  materialId: string,
  input: { title?: string; topicId?: string },
): Promise<MaterialResult> {
  return request<MaterialResult>(`/academic/materials/${materialId}`, {
    method: 'PATCH',
    body: input,
  });
}

/**
 * Ảnh hưởng khi gỡ tài liệu — `TD.04`, cho hộp thoại xác nhận.
 *
 * Ba con số có thể là `null`: chúng nằm ở CSDL riêng của ba dịch vụ AI nên Core
 * chưa đọc được. Gặp `null` thì hiện *chưa đo được* kèm `note`, **đừng hiện 0** —
 * số 0 sẽ bị đọc thành "gỡ cái này không ảnh hưởng gì".
 */
export interface MaterialImpact {
  materialId: string;
  title: string;
  tutorAnswers: number | null;
  pathStages: number | null;
  quizQuestions: number | null;
  note: string;
}

export function getMaterialImpact(materialId: string): Promise<MaterialImpact> {
  return request<MaterialImpact>(`/academic/materials/${materialId}/impact`);
}

/** Gỡ tài liệu — xóa mềm, tệp và các trích dẫn đã lưu vẫn còn nguyên. */
export function removeMaterial(materialId: string): Promise<void> {
  return request<void>(`/academic/materials/${materialId}`, { method: 'DELETE' });
}

/**
 * Tải tệp về máy người dùng.
 *
 * Tệp chảy qua máy chủ để tư cách thành viên lớp được kiểm ở MỖI lần tải, nên
 * không có đường dẫn tĩnh nào gắn thẳng vào `href` được — phải qua hàm này.
 */
export async function downloadMaterial(material: Pick<Material, 'id' | 'fileName'>): Promise<void> {
  const { blob, fileName } = await requestBlob(`/academic/materials/${material.id}/download`);

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName || material.fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Giải phóng ngay: mỗi lần tải để lại một đối tượng trong bộ nhớ trang cho tới
  // khi tải lại trang, và màn này người dùng bấm tải nhiều lần.
  URL.revokeObjectURL(url);
}
