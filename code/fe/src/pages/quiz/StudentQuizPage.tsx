import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { StudentQuizTaking } from '@/components/quiz/StudentQuizTaking';
import { StudentQuizResult } from '@/components/quiz/StudentQuizResult';
import { ApiError } from '@/api/client';
import {
  getAttemptResult,
  saveAttemptAnswer,
  startOrResumeAttempt,
  submitAttempt,
} from '@/api/quiz';
import { apiErrorMessage } from '@/lib/errors';
import type {
  AttemptSavedAnswer,
  QuizExamResult,
  QuizExamSnapshot,
} from '@/types/quiz';

export interface StudentQuizPageProps {
  classId?: string;
  examId?: string;
  attemptId?: string;
  examTitle?: string;
  courseCode?: string;
  courseName?: string;
  onBackToCourse?: () => void;
}

export const StudentQuizPage: React.FC<StudentQuizPageProps> = ({
  classId: propClassId,
  examId: propExamId,
  attemptId: propAttemptId,
  examTitle = 'Bài kiểm tra trắc nghiệm',
  courseCode,
  courseName,
  onBackToCourse,
}) => {
  const params = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const classId = propClassId ?? params.classId ?? searchParams.get('classId') ?? '';
  const examId = propExamId ?? params.examId ?? searchParams.get('examId') ?? '';
  const initialAttemptId =
    propAttemptId ?? params.attemptId ?? searchParams.get('attemptId') ?? '';
  const resolvedExamTitle = searchParams.get('title') || examTitle;

  const [attemptId, setAttemptId] = useState<string>(initialAttemptId);
  const [exam, setExam] = useState<QuizExamSnapshot | null>(null);
  const [savedAnswers, setSavedAnswers] = useState<AttemptSavedAnswer[]>([]);
  const [examResult, setExamResult] = useState<QuizExamResult | null>(null);

  const [loading, setLoading] = useState<boolean>(Boolean(examId || initialAttemptId));
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const loadQuizSession = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Nếu có attemptId (bấm "Xem kết quả" từ danh sách đề), gọi thẳng getAttemptResult(attemptId)
      // để xem kết quả kể cả khi đề đã đóng (không gọi startOrResumeAttempt vì đề đóng sẽ trả 409).
      if (initialAttemptId) {
        const res = await getAttemptResult(initialAttemptId);
        setAttemptId(initialAttemptId);
        setExamResult(res);
        if (res.questions) {
          setExam({
            id: res.examId ?? examId,
            classId,
            title: resolvedExamTitle,
            courseCode,
            courseName,
            totalQuestions: res.totalCount ?? res.questions.length,
            questions: res.questions,
          });
        }
        return;
      }

      if (!classId || !examId) return;

      // Bắt đầu hoặc tiếp tục bài làm đang dở (gọi lại nhiều lần an toàn)
      const started = await startOrResumeAttempt(classId, examId);
      setAttemptId(started.attemptId);

      // Nếu bài làm đã nộp rồi hoặc response không chứa câu hỏi làm bài -> tự động chuyển sang xem kết quả
      if (started.submitted || !started.questions || started.questions.length === 0) {
        try {
          const resultData = await getAttemptResult(started.attemptId);
          setExamResult(resultData);
          if (resultData.questions) {
            setExam({
              id: examId,
              classId,
              title: resolvedExamTitle,
              courseCode,
              courseName,
              totalQuestions: resultData.totalCount ?? resultData.questions.length,
              questions: resultData.questions,
            });
          }
          return;
        } catch (resErr) {
          // Nếu không lấy được kết quả và thật sự không có câu hỏi để làm bài
          if (!started.questions || started.questions.length === 0) {
            setError(
              started.submitted
                ? 'Bài kiểm tra này đã được nộp. Kết quả hiện chưa sẵn sàng hiển thị.'
                : 'Không tìm thấy câu hỏi nào cho bài kiểm tra này.',
            );
            return;
          }
        }
      }

      const questions = started.questions ?? [];
      setExam({
        id: examId,
        classId,
        title: resolvedExamTitle,
        courseCode,
        courseName,
        totalQuestions: questions.length,
        questions,
      });
      setSavedAnswers(started.answers ?? []);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && classId) {
        // Nếu bấm bắt đầu bài đúng lúc đề vừa đóng -> Core trả 409: điều hướng về danh sách đề kèm thông báo và tải lại danh sách
        navigate(`/classes/${classId}?tab=de-trac-nghiem`, {
          replace: true,
          state: {
            quizNotice:
              'Đề kiểm tra này vừa đóng hoặc đã hết thời gian mở. Danh sách đề đã được cập nhật lại.',
          },
        });
        return;
      }
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [classId, examId, initialAttemptId, resolvedExamTitle, courseCode, courseName, navigate]);

  useEffect(() => {
    void loadQuizSession();
  }, [loadQuizSession]);

  const handleSaveAnswer = async (questionId: string, selectedLabels: string) => {
    if (!attemptId) return;
    await saveAttemptAnswer(attemptId, questionId, selectedLabels);
  };

  const handleSubmit = async () => {
    if (!attemptId) return;
    setSubmitting(true);
    setError(null);
    try {
      const resultData = await submitAttempt(attemptId);
      setExamResult(resultData);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleBack = () => {
    if (onBackToCourse) {
      onBackToCourse();
    } else {
      navigate(-1);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#fafaf9] p-8 text-center text-xs text-stone-500">
        Đang tải dữ liệu bài kiểm tra…
      </div>
    );
  }

  if (error && !exam && !examResult) {
    return (
      <div className="mx-auto max-w-3xl p-8">
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-5"
        >
          <p className="text-xs leading-5 text-rose-800">{error}</p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void loadQuizSession()}
              className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              Thử lại
            </button>
            <button
              type="button"
              onClick={handleBack}
              className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-stone-800"
            >
              Quay lại lớp học
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (examResult) {
    return (
      <StudentQuizResult
        exam={exam}
        result={examResult}
        onBackToCourse={handleBack}
      />
    );
  }

  if (!exam) {
    return (
      <div className="min-h-screen bg-[#fafaf9] p-8 text-center text-xs text-stone-500">
        Chưa chọn bài kiểm tra để bắt đầu làm bài.
      </div>
    );
  }

  return (
    <StudentQuizTaking
      exam={exam}
      initialAnswers={savedAnswers}
      onSaveAnswer={handleSaveAnswer}
      onSubmit={handleSubmit}
      onBackToCourse={handleBack}
      submitting={submitting}
      error={error}
    />
  );
};
export default StudentQuizPage;
