/**
 * Dữ liệu giả lập phục vụ dựng khung giao diện Sprint 5 (QLTN - AI Quiz Generation).
 * Tuân thủ quy ước đặt tên `*.mock.ts` để phân biệt rõ ràng với tầng API thật.
 */

import type {
  QuizGenerationConfigState,
  QuizQuestion,
  GenerationTask,
  ExclusiveLockState,
  QuizExamSnapshot,
  QuizExamResult,
} from '@/types/quiz';

export const MOCK_QUIZ_CONFIG: QuizGenerationConfigState = {
  sourceDocId: 'mat-c4',
  sourceDocName: 'Slide_Chuong4_BST_AVL.pdf',
  totalDocPages: 42,
  fromPage: 12,
  toPage: 28,
  scopeSummary: 'Phạm vi: 17 trang — Chương 4: Cây AVL & Phép xoay',
  totalQuestions: 20,
  bloomDistribution: {
    nhanBietPercent: 30,
    thongHieuPercent: 40,
    vanDungPercent: 30,
    nhanBietCount: 6,
    thongHieuCount: 8,
    vanDungCount: 6,
  },
  autoDetailedExplanation: true,
  semanticDeduplicationCheck: true,
  aiFocusNote: 'Tập trung sâu vào phép xoay kép LR/RL và cách tính hệ số cân bằng Balance Factor',
};

export const MOCK_GENERATION_CONFIG = MOCK_QUIZ_CONFIG;

export const MOCK_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q-01',
    number: 1,
    bloomLevel: 'van_dung',
    sourceDocName: 'Slide_Chuong4_BST.pdf',
    sourcePageNumber: 18,
    sourceSection: 'Mục 4.3',
    stem: 'Cho cây AVL ban đầu rỗng, lần lượt chèn các khóa **10, 20, 30**. Thao tác xoay nào sau đây sẽ được thực hiện để tái cân bằng cây?',
    options: [
      { id: 'opt-1a', label: 'A', content: 'Xoay đơn sang phải (Right Rotation)', isCorrect: false },
      { id: 'opt-1b', label: 'B', content: 'Xoay đơn sang trái (Left Rotation) tại nút 10', isCorrect: true },
      { id: 'opt-1c', label: 'C', content: 'Xoay kép Trái - Phải (Left-Right Rotation)', isCorrect: false },
      { id: 'opt-1d', label: 'D', content: 'Không cần xoay vì cây vẫn thỏa mãn hệ số cân bằng', isCorrect: false },
    ],
    explanation:
      'Khi chèn `10 -> 20 -> 30`, hệ số cân bằng tại nút gốc 10 là -2 (lệch hoàn toàn sang phải, trường hợp `Right-Right`). Do đó cần thực hiện phép xoay đơn sang trái tại nút 10 để nút 20 lên làm gốc mới.',
  },
  {
    id: 'q-02',
    number: 2,
    bloomLevel: 'nhan_biet',
    sourceDocName: 'Slide_Chuong4_BST.pdf',
    sourcePageNumber: 14,
    sourceSection: 'Mục 4.1',
    stem: 'Độ phức tạp thời gian khi tìm kiếm một phần tử trên cây AVL có `N` nút trong trường hợp xấu nhất là bao nhiêu?',
    options: [
      { id: 'opt-2a', label: 'A', content: 'O(1)', isCorrect: false },
      { id: 'opt-2b', label: 'B', content: 'O(log N)', isCorrect: true },
      { id: 'opt-2c', label: 'C', content: 'O(N)', isCorrect: false },
      { id: 'opt-2d', label: 'D', content: 'O(N log N)', isCorrect: false },
    ],
    explanation:
      'Cây AVL luôn bảo đảm độ cao `h <= 1.44 log2(N)`. Mọi thao tác tìm kiếm chỉ duyệt theo chiều cao của cây nên có độ phức tạp trường hợp xấu nhất là `O(log N)`.',
  },
  {
    id: 'q-03',
    number: 3,
    bloomLevel: 'thong_hieu',
    sourceDocName: 'Slide_Chuong4_BST.pdf',
    sourcePageNumber: 16,
    sourceSection: 'Mục 4.2',
    stem: 'Hệ số cân bằng (Balance Factor) của một nút `P` trong cây AVL được định nghĩa như thế nào?',
    options: [
      { id: 'opt-3a', label: 'A', content: 'Chiều cao cây con trái trừ chiều cao cây con phải: `height(left) - height(right)`', isCorrect: true },
      { id: 'opt-3b', label: 'B', content: 'Số nút cây con trái trừ số nút cây con phải', isCorrect: false },
      { id: 'opt-3c', label: 'C', content: 'Tổng số nút lá chia cho tổng số nút trong', isCorrect: false },
      { id: 'opt-3d', label: 'D', content: 'Bậc tối đa của các nút con', isCorrect: false },
    ],
    explanation:
      'Theo chuẩn định nghĩa AVL, hệ số cân bằng của nút `P` bằng chiều cao nhánh trái trừ nhánh phải (hoặc ngược lại tùy quy ước bài giảng, ở đây `BF = height(left) - height(right) ∈ {-1, 0, 1}`).',
  },
];

export const MOCK_LOCK_STATE: ExclusiveLockState = {
  isLocked: true,
  lockedBy: 'Giảng viên phụ trách (TP)',
  expiresInSeconds: 822, // 13:42
  extensionCount: 0,
  maxExtensions: 3,
};

export const MOCK_GENERATION_TASK: GenerationTask = {
  taskId: 'task-gen-01',
  classId: 'class-it3080',
  courseCode: 'CS101',
  courseName: 'Cấu trúc Dữ liệu & Giải thuật',
  sourceDocName: 'Slide_Chuong4_BST_AVL.pdf',
  status: 'processing',
  progressPercent: 65,
  currentStep: 'Đang bóc tách Text Layer và phân rã Bloom...',
  questionCount: 20,
  createdAt: '2026-11-28T23:50:00Z',
};

export const MOCK_EXAM_SNAPSHOT: QuizExamSnapshot = {
  id: 'exam-c4-avl',
  title: 'Kiểm tra Trắc nghiệm: Chương 4 — Cây BST & AVL',
  courseCode: 'CS101',
  courseName: 'Cấu trúc Dữ liệu & Giải thuật',
  totalQuestions: 3,
  questions: MOCK_QUESTIONS,
};

export const MOCK_EXAM_RESULT: QuizExamResult = {
  examId: 'exam-c4-avl',
  score: 10,
  totalScore: 10,
  correctCount: 3,
  totalCount: 3,
  bloomBreakdown: {
    nhanBiet: { correct: 1, total: 1 },
    thongHieu: { correct: 1, total: 1 },
    vanDung: { correct: 1, total: 1 },
  },
  studentAnswers: {
    'q-01': ['opt-1b'],
    'q-02': ['opt-2b'],
    'q-03': ['opt-3a'],
  },
};
