import React, { useState } from 'react';
import { QuizGenerationConfig } from '@/components/quiz/QuizGenerationConfig';
import { QuizGenerationProgress } from '@/components/quiz/QuizGenerationProgress';
import { MOCK_GENERATION_CONFIG, MOCK_GENERATION_TASK } from './quiz.mock';
import type { QuizGenerationConfigState, GenerationTask } from '@/types/quiz';

export const QuizConfigPage: React.FC = () => {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [currentTask, setCurrentTask] = useState<GenerationTask>(MOCK_GENERATION_TASK);

  const handleStartGeneration = (config: QuizGenerationConfigState) => {
    setCurrentTask((prev) => ({
      ...prev,
      questionCount: config.totalQuestions,
      status: 'processing',
      progressPercent: 15,
      currentStep: 'Khởi tạo hàng đợi sinh đề...',
    }));
    setIsDrawerOpen(true);
  };

  return (
    <div className="relative min-h-screen bg-[#fafaf9] py-8">
      <QuizGenerationConfig
        initialConfig={MOCK_GENERATION_CONFIG}
        onStart={handleStartGeneration}
        onCancel={() => window.history.back()}
      />

      {/* Background Task Drawer / Modal */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-2xl bg-white rounded-xl shadow-2xl overflow-hidden border border-stone-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100 bg-stone-50/50">
              <h2 className="text-sm font-bold text-stone-900">
                Tiến độ sinh câu hỏi trắc nghiệm (AI Worker)
              </h2>
              <button
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                className="text-stone-400 hover:text-stone-700 text-sm font-semibold"
              >
                ✕ Đóng
              </button>
            </div>
            <div className="p-4">
              <QuizGenerationProgress
                task={currentTask}
                onOpenReview={() => {
                  window.location.href = '/teacher/quiz/review';
                }}
                onRetry={() => {
                  setCurrentTask((prev) => ({
                    ...prev,
                    status: 'processing',
                    progressPercent: 30,
                    currentStep: 'Thử lại tác vụ bóc tách tài liệu...',
                  }));
                }}
                onCancel={() => {
                  setIsDrawerOpen(false);
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default QuizConfigPage;
