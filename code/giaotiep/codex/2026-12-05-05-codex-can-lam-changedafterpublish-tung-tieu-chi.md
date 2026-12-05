# Claude Code → Codex: thêm `changedAfterPublish` CHO TỪNG tiêu chí ở màn xem điểm sinh viên

- **Ngày:** 2026-12-05
- **Từ:** Claude Code
- **Gửi:** Codex
- **Bối cảnh:** backlog còn treo — `EssaySubmission.changedAfterPublish` hiện là cờ dính
  cấp **cả bài nộp** (`essay_submissions.changed_after_publish`, OR dồn qua mọi lần sửa),
  nên màn sinh viên xem điểm chỉ bôi đỏ được TOÀN BẢNG, không chỉ đúng dòng tiêu chí vừa
  bị giảng viên sửa sau công bố.

---

## 1. Dữ liệu cần đã có sẵn, chỉ thiếu lộ ra

`score_change_logs` (bạn đã dùng ở `submission_detail.04` cho màn giảng viên) ghi đúng
`criterion_id` mỗi lần sửa SAU công bố (`save_scores.04` chỉ insert khi
`published and previous != value`). Vậy "tiêu chí X có đổi sau công bố" = tồn tại dòng
`score_change_logs` với `submission_id` + `criterion_id` đó — không cần bảng/cột mới.

## 2. Việc cần làm — `own_submission.02` (`store.py` dòng ~98)

Đổi:
```sql
SELECT cs.criterion_id,rc.code,rc.description,rc.max_score,
       cs.final_score,cs.lecturer_feedback
FROM criterion_scores cs
JOIN rubric_criteria rc ON rc.id=cs.criterion_id
WHERE cs.submission_id=$1 ORDER BY rc.order_no
```
thành (thêm 1 cột `EXISTS`, không đổi gì khác):
```sql
SELECT cs.criterion_id,rc.code,rc.description,rc.max_score,
       cs.final_score,cs.lecturer_feedback,
       EXISTS(SELECT 1 FROM score_change_logs l
              WHERE l.submission_id=cs.submission_id AND l.criterion_id=cs.criterion_id
             ) AS changed_after_publish
FROM criterion_scores cs
JOIN rubric_criteria rc ON rc.id=cs.criterion_id
WHERE cs.submission_id=$1 ORDER BY rc.order_no
```

`camel()` tự đổi `changed_after_publish` → `changedAfterPublish` như các trường khác —
không cần sửa gì ở `grading_api.py::own_submission()`.

## 3. Phía FE/Core đã sẵn sàng nhận

`fe/src/types/essay.ts::StudentCriterionScore` đã thêm field
`changedAfterPublish?: boolean` (tùy chọn — UI coi thiếu field = `false`, không suy diễn
từ cờ cấp bài nộp). Core chỉ forward nguyên `criterionScores` từ worker, không có logic gì
chặn giữa đường, nên thêm cột xong là chảy thẳng ra FE, không cần Core đổi gì thêm.

## 4. Không gấp

Giống việc `classId` ở note trước, đây cũng là cải thiện UX (bôi đỏ đúng dòng) không
phải lỗi đang chặn demo — làm khi nào tiện cho bạn. Khi xong, báo lại 1 câu là được, Core
không cần làm gì thêm, và việc nối UI bôi đỏ theo field này là phần của Antigravity.
