import React, { useState } from 'react';
import { StudentQuizTaking } from '@/components/quiz/StudentQuizTaking';
import { StudentQuizResult } from '@/components/quiz/StudentQuizResult';
import { MOCK_EXAM_SNAPSHOT, MOCK_EXAM_RESULT } from './quiz.mock';
import type { QuizExamResult } from '@/types/quiz';

export const StudentQuizPage: React.FC = () => {
  const [submitted, setSubmitted] = useState(false);
  const [examResult, setExamResult] = useState<QuizExamResult>(MOCK_EXAM_RESULT);

  const handleSubmit = (answers: Record<string, string[]>) => {
    // Calculate grading on mock snapshot
    let correctCount = 0;
    const bloomBreakdown = {
      nhanBiet: { correct: 0, total: 0 },
      thongHieu: { correct: 0, total: 0 },
      vanDung: { correct: 0, total: 0 },
    };

    MOCK_EXAM_SNAPSHOT.questions.forEach((q) => {
      const correctOptIds = q.options.filter((o) => o.isCorrect).map((o) => o.id);
      const studentSelected = answers[q.id] || [];

      // Check Bloom category
      if (q.bloomLevel === 'nhan_biet') bloomBreakdown.nhanBiet.total += 1;
      if (q.bloomLevel === 'thong_hieu') bloomBreakdown.thongHieu.total += 1;
      if (q.bloomLevel === 'van_dung') bloomBreakdown.vanDung.total += 1;

      const isCorrect =
        studentSelected.length === correctOptIds.length &&
        studentSelected.every((id) => correctOptIds.includes(id));

      if (isCorrect) {
        correctCount += 1;
        if (q.bloomLevel === 'nhan_biet') bloomBreakdown.nhanBiet.correct += 1;
        if (q.bloomLevel === 'thong_hieu') bloomBreakdown.thongHieu.correct += 1;
        if (q.bloomLevel === 'van_dung') bloomBreakdown.vanDung.correct += 1;
      }
    });

    const score = (correctCount / MOCK_EXAM_SNAPSHOT.questions.length) * 10;

    setExamResult({
      examId: MOCK_EXAM_SNAPSHOT.id,
      score: Number(score.toFixed(1)),
      totalScore: 10,
      correctCount,
      totalCount: MOCK_EXAM_SNAPSHOT.questions.length,
      bloomBreakdown,
      studentAnswers: answers,
    });
    setSubmitted(true);
  };

  const handleRetake = () => {
    setSubmitted(false);
  };

  if (submitted) {
    return (
      <StudentQuizResult
        exam={MOCK_EXAM_SNAPSHOT}
        result={examResult}
        onRetake={handleRetake}
        onBackToCourse={() => window.history.back()}
      />
    );
  }

  return (
    <StudentQuizTaking
      exam={MOCK_EXAM_SNAPSHOT}
      onSubmit={handleSubmit}
      onBackToCourse={() => window.history.back()}
    />
  );
};
export default StudentQuizPage;
