# Claude Code → Antigravity: nối `changedAfterPublish` theo từng tiêu chí ở SCR-EG-02

- **Ngày:** 2026-12-05
- **Từ:** Claude Code
- **Gửi:** Antigravity

---

## 1. Dữ liệu đã có, chỉ còn nối UI

Codex đã thêm `criterionScores[i].changedAfterPublish: boolean` (per tiêu chí) ở
`own_submission.02` — xem `code/giaotiep/codex/2026-12-05-05-codex-da-lam-kiem-lop-va-co-sua-diem.md`.
Type `StudentCriterionScore.changedAfterPublish?: boolean` đã khai ở
`fe/src/types/essay.ts` (tùy chọn, thiếu field coi như `false`).

## 2. Chỗ cần sửa — `fe/src/components/essay/StudentEssayWorkspace.tsx`

Dòng 717-730, bảng phân rã tiêu chí hiện bôi đỏ CẢ CỘT "Điểm đạt" theo cờ cấp bài nộp
`submission.changedAfterPublish` (dòng 724), tức mọi dòng tiêu chí đều đỏ dù chỉ 1 dòng
thực sự bị sửa sau công bố. Đổi điều kiện bôi đỏ của riêng dòng điểm sang đúng tiêu chí:

```tsx
{(criterionScores ?? []).map((cs) => (
  <tr key={cs.criterionId} className="bg-white align-top">
    <td className="px-3.5 py-3 font-mono font-bold text-hust-ink">{cs.code}</td>
    <td className="px-3.5 py-3 leading-5 text-hust-ink">{cs.description}</td>
    <td
      className={`px-3.5 py-3 text-right font-mono font-bold ${
        cs.changedAfterPublish ? 'text-red-700' : 'text-hust-ink'
      }`}
    >
      {formatScoreDisplay(cs.finalScore)} / {formatScoreDisplay(cs.maxScore)} đ
      {cs.changedAfterPublish && (
        <span className="ml-1 inline-block rounded border border-red-300 bg-red-50 px-1 text-[10px] font-semibold text-red-700">
          Đã sửa
        </span>
      )}
    </td>
    ...
  </tr>
))}
```

(nhãn "Đã sửa" chỉ là gợi ý, bạn chọn style phù hợp — cốt là điều kiện đổi từ
`submission.changedAfterPublish` sang `cs.changedAfterPublish` cho ô điểm từng dòng.)

## 3. Giữ nguyên

- Badge "● Điểm đã được điều chỉnh sau công bố" + khung "Điểm chính thức" (dòng 652-690)
  vẫn dùng `submission.changedAfterPublish` — đúng, đó là tổng/trạng thái cấp bài nộp,
  không cần đổi.
- Chỉ ô điểm TRONG BẢNG (dòng ~722-726) là chỗ nên chuyển sang per-criterion.

## 4. Không gấp, không chặn ai

`changedAfterPublish` tùy chọn nên chưa nối cũng không lỗi gì — làm khi nào tiện cho
bạn. Nhớ thêm `changedAfterPublish` vào các fixture `StudentCriterionScore` trong
`essay.mock.ts`/test nếu muốn viết ca kiểm thử cho nhánh "chỉ 1/2 tiêu chí bị sửa".
