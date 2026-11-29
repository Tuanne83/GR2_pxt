import React, { useState } from 'react';
import { QuizReviewEditor } from '@/components/quiz/QuizReviewEditor';
import { MOCK_QUESTIONS, MOCK_LOCK_STATE } from './quiz.mock';
import type { QuizQuestion, ExclusiveLockState } from '@/types/quiz';

export const QuizEditorPage: React.FC = () => {
  const [questions] = useState<QuizQuestion[]>(MOCK_QUESTIONS);
  const [lockState] = useState<ExclusiveLockState>(MOCK_LOCK_STATE);

  const handleSaveDraft = (saved: QuizQuestion[]) => {
    console.log('Saved draft questions:', saved);
  };

  const handleExportToBank = (exported: QuizQuestion[]) => {
    console.log('Exported to question bank:', exported);
  };

  return (
    <div className="min-h-screen bg-[#fafaf9] py-8">
      <QuizReviewEditor
        quizTitle="Kiểm tra Trắc nghiệm: Chương 4 — Cây BST & AVL"
        initialQuestions={questions}
        initialLockState={lockState}
        onBackToConfig={() => window.history.back()}
        onSaveDraft={handleSaveDraft}
        onExportToBank={handleExportToBank}
      />
    </div>
  );
};
export default QuizEditorPage;
