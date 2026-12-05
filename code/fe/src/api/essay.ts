import { request, requestBlob } from './client';
import type {
  CreateAssignmentInput,
  CriterionScoreInput,
  EssayAssignment,
  EssayRubric,
  MySubmissionView,
  PatchAssignmentInput,
  PromptAttachment,
  PublishScoresResult,
  RubricCriterionInput,
  SubmissionDetail,
  SubmissionList,
} from '@/types/essay';

/**
 * Tầng gọi API phân hệ Chấm bài tự luận theo barem (`MD.CBTL`).
 *
 * Mọi yêu cầu đi qua cổng Core (`/api/essay/...`) và tự có `Authorization` nhờ
 * `request()` của `./client`. Lỗi thoát ra là `ApiError` mang `code` theo danh mục
 * (`E-EG-01`, `E-EG-02`, ...) — giao diện gọi `errorMessage(code)` là ra đúng câu chữ
 * tài liệu, không nơi nào tự chế câu thông báo.
 *
 * `E-EG-05` không có trong danh mục và đó là chủ đích: nó thuộc luồng phúc khảo đã cắt
 * khỏi S6 (`sprint-roadmap2.md` Mục 4.5).
 */

// ──────────────── 1. Đề bài và bảng barem — giảng viên (FC.CBTL.TDB) ────────────────

/** Tạo bài tập tự luận ở trạng thái nháp. Chưa mở cổng nhận bài cho sinh viên. */
export function createAssignment(
  classId: string,
  body: CreateAssignmentInput,
): Promise<EssayAssignment> {
  return request<EssayAssignment>(`/essay/classes/${classId}/assignments`, {
    method: 'POST',
    body,
  });
}

/** Danh sách bài tập tự luận của lớp. */
export function listAssignments(classId: string): Promise<{ assignments: EssayAssignment[] }> {
  return request<{ assignments: EssayAssignment[] }>(`/essay/classes/${classId}/assignments`);
}

/** Xem một bài tập kèm bảng barem và bảng độ phủ chuẩn đầu ra. */
export function getAssignment(
  assignmentId: string,
): Promise<{ assignment: EssayAssignment; rubric: EssayRubric }> {
  return request<{ assignment: EssayAssignment; rubric: EssayRubric }>(
    `/essay/assignments/${assignmentId}`,
  );
}

/** Sửa thông tin bài tập. Chỉ gửi trường cần sửa. */
export function updateAssignment(
  assignmentId: string,
  body: PatchAssignmentInput,
): Promise<EssayAssignment> {
  return request<EssayAssignment>(`/essay/assignments/${assignmentId}`, {
    method: 'PATCH',
    body,
  });
}

/**
 * Nhờ AI gợi ý 3 đến 5 tiêu chí barem từ đề bài và đáp án tóm tắt (`BR-01`).
 *
 * Trả về **đề xuất chưa lưu** — giảng viên sửa rồi gọi `saveRubric()` mới ghi. Dịch vụ
 * gợi ý gián đoạn thì tuyến này ném lỗi, và `BR-01` buộc giao diện **vẫn cho nhập tay
 * bình thường**: khóa nút trong lúc chờ, hỏng thì mở lại nút, không chặn cả form.
 */
export function suggestRubric(
  assignmentId: string,
): Promise<{ criteria: RubricCriterionInput[] }> {
  return request<{ criteria: RubricCriterionInput[] }>(
    `/essay/assignments/${assignmentId}/rubric/suggest`,
    { method: 'POST' },
  );
}

/**
 * Ghi lại **cả bảng** barem. Thứ tự trong mảng là thứ tự hiển thị.
 *
 * Ghi cả bảng thay vì sửa từng tiêu chí vì `BR-01` ràng buộc trên tổng điểm: sửa lẻ thì
 * mỗi bước trung gian đều vi phạm tổng `10.0` và không có lúc nào bảng hợp lệ để kiểm.
 *
 * Tuyến này **không** chặn khi tổng khác `10.0` — `BR-14` cho lưu barem còn dở. Phép
 * kiểm `E-EG-01` nằm ở `publishAssignment()`.
 */
export function saveRubric(
  assignmentId: string,
  criteria: RubricCriterionInput[],
): Promise<EssayRubric> {
  return request<EssayRubric>(`/essay/assignments/${assignmentId}/rubric`, {
    method: 'PUT',
    body: { criteria },
  });
}

/**
 * Xuất bản bài tập, mở cổng nhận bài cho lớp (`AC.01`).
 *
 * Đây là chỗ `E-EG-01` được ném: tổng barem khác `10.0`, có tiêu chí điểm không dương,
 * quá 10 tiêu chí, hoặc mốc thời gian sai.
 */
export function publishAssignment(assignmentId: string): Promise<EssayAssignment> {
  return request<EssayAssignment>(`/essay/assignments/${assignmentId}/publish`, {
    method: 'POST',
  });
}

/**
 * Đính kèm (hoặc thay) tệp PDF minh họa đề bài, tối đa 20 MB (`FC.CBTL.TDB.08`).
 *
 * Gọi lại khi đề bài đã có tệp thì thay tệp cũ — không cần gỡ trước. Tệp sai định dạng
 * hoặc quá nặng trả `E-EG-04`, cùng ngưỡng với bài nộp của sinh viên.
 */
export function uploadPromptAttachment(
  assignmentId: string,
  file: File,
): Promise<EssayAssignment> {
  const form = new FormData();
  form.append('file', file);

  return request<EssayAssignment>(`/essay/assignments/${assignmentId}/prompt-attachment`, {
    method: 'PUT',
    body: form,
  });
}

/** Gỡ tệp minh họa đề bài. */
export function removePromptAttachment(assignmentId: string): Promise<EssayAssignment> {
  return request<EssayAssignment>(`/essay/assignments/${assignmentId}/prompt-attachment`, {
    method: 'DELETE',
  });
}

/**
 * Tải tệp minh họa đề bài về máy — mở cho mọi thành viên lớp (giảng viên và sinh viên).
 *
 * Theo đúng khuôn `downloadMaterial()`: tải Blob rồi tự tạo link bấm, không expose URL
 * trực tiếp vì tuyến này cần `Authorization`.
 */
export async function downloadPromptAttachment(
  assignmentId: string,
  attachment: Pick<PromptAttachment, 'fileName'>,
): Promise<void> {
  const { blob } = await requestBlob(`/essay/assignments/${assignmentId}/prompt-attachment/download`);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = attachment.fileName;
  link.click();
  URL.revokeObjectURL(url);
}

// ──────────────── 2. Làm bài và nộp bài — sinh viên (FC.CBTL.LNB) ────────────────

/**
 * Mở bài tập kèm bài nộp của chính người gọi.
 *
 * `submission` là `null` khi chưa từng mở bài. `criterionScores` chỉ có khi điểm đã công
 * bố — Core cắt trường đó ở các trạng thái khác theo `BR-05`.
 */
export function getMySubmission(assignmentId: string): Promise<MySubmissionView> {
  return request<MySubmissionView>(`/essay/assignments/${assignmentId}/my-submission`);
}

/**
 * Lưu nháp nội dung đang soạn — gọi mỗi 30 giây (`BR-03`).
 *
 * Tuyến duy nhất được gọi theo chu kỳ. Hỏng mạng thì **giữ nội dung trên màn hình** và
 * cảnh báo, đừng xóa: lần mở lại trang, `draftText` cùng `draftSavedAt` là nguồn cho
 * thanh khôi phục bản nháp.
 */
export function saveDraft(
  assignmentId: string,
  draftText: string,
): Promise<{ draftSavedAt: string }> {
  return request<{ draftSavedAt: string }>(`/essay/assignments/${assignmentId}/draft`, {
    method: 'PUT',
    body: { draftText },
  });
}

/**
 * Nộp bài dạng văn bản gõ trực tiếp. Được nộp đè nhiều lần trước hạn đóng (`BR-02`).
 *
 * Chuyển bài sang *Đã nộp*, **chưa** đẩy vào hàng đợi chấm — việc đó do `confirmSubmission()`.
 */
export function submitText(
  assignmentId: string,
  contentText: string,
): Promise<{ submissionId: string; isLate: boolean; version: number }> {
  return request<{ submissionId: string; isLate: boolean; version: number }>(
    `/essay/assignments/${assignmentId}/submission`,
    { method: 'POST', body: { contentText } },
  );
}

/**
 * Nộp bài dạng tệp PDF, tối đa 20 MB (`BR-03`).
 *
 * S6 **chỉ nhận `.pdf`** — ảnh quét bài viết tay thuộc phần OCR đã cắt, nên nhận ảnh vào
 * là nhận một tệp không ai bóc tách được. Tệp sai định dạng hoặc quá nặng trả `E-EG-04`.
 * Nên chặn trước ở giao diện để sinh viên không phải chờ tải lên 25 MB mới biết bị từ chối.
 */
export function submitFile(
  assignmentId: string,
  file: File,
): Promise<{ submissionId: string; isLate: boolean; version: number; fileName: string }> {
  const form = new FormData();
  form.append('file', file);

  return request<{ submissionId: string; isLate: boolean; version: number; fileName: string }>(
    `/essay/assignments/${assignmentId}/submission/file`,
    { method: 'POST', body: form },
  );
}

/**
 * Chốt khóa bài và đẩy vào hàng đợi chấm (`BR-02`).
 *
 * Một chiều: sau lệnh này bài sang *Đang chấm* và không nộp lại được (`E-EG-02`). Giao
 * diện phải hỏi xác nhận trước khi gọi.
 */
export function confirmSubmission(
  submissionId: string,
): Promise<{ status: 'grading'; lockedAt: string }> {
  return request<{ status: 'grading'; lockedAt: string }>(
    `/essay/submissions/${submissionId}/confirm`,
    { method: 'POST' },
  );
}

// ──────────────── 3. Chấm và công bố — giảng viên (FC.CBTL.KGC, CBD) ────────────────

/**
 * Danh sách bài nộp của lớp cho thanh điều hướng của không gian chấm.
 *
 * Dạng gọn, **không có thanh tiến độ chấm thời gian thực** — đó là `FC.CBTL.QLC` đã cắt
 * khỏi S6. Muốn cập nhật trạng thái thì gọi lại tuyến này.
 */
export function listSubmissions(assignmentId: string): Promise<SubmissionList> {
  return request<SubmissionList>(`/essay/assignments/${assignmentId}/submissions`);
}

/** Một bài nộp kèm điểm AI đề xuất, câu bằng chứng và lưu vết sửa điểm. */
export function getSubmissionDetail(submissionId: string): Promise<SubmissionDetail> {
  return request<SubmissionDetail>(`/essay/submissions/${submissionId}`);
}

/**
 * Tải tệp PDF của một bài nộp về máy — mở cho chính sinh viên nộp bài hoặc giảng viên
 * phụ trách lớp (`BR-12`). Chỉ gọi khi `submission.fileType === 'pdf'` — bài nộp dạng
 * văn bản không có tệp, gọi vào sẽ nhận 404.
 *
 * Theo đúng khuôn `downloadPromptAttachment()`.
 */
export async function downloadSubmissionFile(
  submissionId: string,
  fileName: string,
): Promise<void> {
  const { blob } = await requestBlob(`/essay/submissions/${submissionId}/file`);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * Ghi điểm chốt và nhận xét của giảng viên cho từng tiêu chí (`BR-05`).
 *
 * Bài đã công bố thì `reason` là **bắt buộc** (`BR-11`): mọi lần sửa điểm sau công bố đều
 * phải lưu vết kèm lý do. Phản hồi mang `changedAfterPublish: true` — đó là tín hiệu bôi
 * đỏ, đừng tự suy từ việc người dùng vừa bấm lưu.
 */
export function saveScores(
  submissionId: string,
  scores: CriterionScoreInput[],
  reason?: string,
): Promise<{ finalTotalScore: string; changedAfterPublish: boolean }> {
  return request<{ finalTotalScore: string; changedAfterPublish: boolean }>(
    `/essay/submissions/${submissionId}/scores`,
    { method: 'PUT', body: reason === undefined ? { scores } : { scores, reason } },
  );
}

/**
 * Lưu đánh giá, chuyển bài sang *Đã duyệt* (`AC.05`).
 *
 * Bài đang *Chấm lỗi* mà giảng viên tự nhập điểm thì cũng dùng tuyến này, và đi **thẳng**
 * sang *Đã duyệt* chứ không qua *Chờ giảng viên duyệt* (`BR-15` lối ra b) — chấm thủ công
 * là chính giảng viên cho điểm nên không cần tự duyệt lại mình.
 */
export function approveSubmission(
  submissionId: string,
): Promise<{ status: 'approved'; finalTotalScore: string }> {
  return request<{ status: 'approved'; finalTotalScore: string }>(
    `/essay/submissions/${submissionId}/approve`,
    { method: 'POST' },
  );
}

/** Đẩy một bài *Chấm lỗi* về hàng đợi chấm (`BR-15` lối ra a, `AC.06`). */
export function regradeByAi(submissionId: string): Promise<{ status: 'grading' }> {
  return request<{ status: 'grading' }>(`/essay/submissions/${submissionId}/regrade-ai`, {
    method: 'POST',
  });
}

/**
 * Phê duyệt hàng loạt và công bố điểm cho cả lớp (`AC.09`).
 *
 * Bài đang *Chấm lỗi* được hệ thống tự giữ lại, trả về trong `heldBack` để hộp thoại nêu
 * tên — `BR-08`. Hộp thoại **không có phổ điểm**: phần đó đã cắt khỏi S6, backend không
 * trả điểm cao nhất, thấp nhất hay trung bình.
 */
export function publishScores(assignmentId: string): Promise<PublishScoresResult> {
  return request<PublishScoresResult>(`/essay/assignments/${assignmentId}/publish-scores`, {
    method: 'POST',
  });
}
