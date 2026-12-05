import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import ClassWorkspacePage from '@/pages/course/ClassWorkspacePage';
import { DualPaneCitationWorkspace } from '@/pages/course/DualPaneCitationWorkspace';
import { MaterialsPanel } from '@/components/course/MaterialsPanel';
import { OutcomesPanel } from '@/components/course/OutcomesPanel';
import { CourseTopicsPanel } from '@/components/course/CourseTopicsPanel';
import { StudentExamListPanel } from '@/components/quiz/StudentExamListPanel';
import { InstructorExamListPanel } from '@/components/quiz/InstructorExamListPanel';
import { NotificationBell } from '@/components/layout/NotificationBell';
import { getCurrentUser, type UserRole } from '@/api/auth';
import { ApiError } from '@/api/client';
import { errorMessage } from '@/api/errors';
import { listInstructorExams, listPublishedExams, type InstructorExamOverview } from '@/api/quiz';
import type { PublishedQuizExamItem } from '@/types/quiz';
import { listAssignments } from '@/api/essay';
import type { EssayAssignment } from '@/types/essay';
import { EssayAssignmentListPanel } from '@/components/essay/EssayAssignmentListPanel';
import { PathPage } from '@/pages/path/PathPage';
import { getClassWorkspace, type ClassWorkspace } from '@/api/workspace';
import {
  downloadMaterial,
  getMaterialImpact,
  listMaterials,
  removeMaterial,
  replaceMaterialVersion,
  updateMaterial,
  uploadMaterial,
  type MaterialList,
} from '@/api/materials';
import {
  approveSyllabus,
  createOutcome,
  deleteOutcome,
  getSyllabusStatus,
  hideOutcome,
  listOutcomes,
  retrySyllabus,
  showOutcome,
  updateOutcome,
  uploadSyllabus,
  type OutcomeList,
  type SyllabusStatusResponse,
} from '@/api/outcomes';
import {
  createTopic,
  deleteTopic,
  hideTopic,
  listTopics,
  reorderTopics,
  showTopic,
  updateTopic,
  type TopicList,
} from '@/api/topics';
import { TutorChatPanel, type ChatCitation, type ChatMessage } from '@/components/tutor/TutorChatPanel';
import { LessonMaterialsCard, type LessonDoc } from '@/components/tutor/LessonMaterialsCard';
import { useTutorChat, type TutorChat } from '@/lib/useTutorChat';
import { apiErrorMessage } from '@/lib/errors';
import { useNotificationBox } from '@/lib/useNotificationBox';

/**
 * Nối `SCR-03` với backend — `FC.LMSC.KGL`, `TLH`, `CDR`, `DMC`.
 *
 * Mỗi tab tự nạp dữ liệu khi được mở (không tải hết một lần), và nạp lại sau
 * mỗi thao tác ghi để màn luôn phản ánh đúng trạng thái máy chủ.
 */

const HOME: Record<UserRole, string> = {
  admin: '/admin/catalog',
  instructor: '/instructor/courses',
  student: '/student/courses',
};

/** Khung nạp dữ liệu dùng chung cho các tab con. */
function useRemote<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setData(await load());
      setError(null);
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  }, [load]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, error, reload };
}

function TabState({ error, onRetry, children }: { error: string | null; onRetry: () => void; children: ReactNode }) {
  if (error) {
    return (
      <div role="alert" className="flex flex-col items-start gap-3 rounded-lg border border-hust-errorborder bg-hust-errorbg p-5">
        <p className="text-xs leading-5 text-hust-error">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="rounded-md border border-hust-subtle bg-white px-3 py-1.5 text-xs font-medium hover:bg-hust-support"
        >
          Thử lại
        </button>
      </div>
    );
  }
  return <>{children}</>;
}

const Loading = ({ what }: { what: string }) => (
  <p className="rounded-lg border border-hust-subtle bg-white px-6 py-10 text-center text-xs text-hust-placeholder">
    Đang tải {what}…
  </p>
);

function MaterialsTab({ classId }: { classId: string }) {
  const load = useCallback(() => listMaterials(classId), [classId]);
  const { data, error, reload } = useRemote<MaterialList>(load);

  return (
    <TabState error={error} onRetry={() => void reload()}>
      {!data ? (
        <Loading what="tài liệu" />
      ) : (
        <MaterialsPanel
          list={data}
          onUpload={async (input) => {
            await uploadMaterial(classId, input);
            await reload();
          }}
          onUpdate={async (id, input) => {
            await updateMaterial(id, input);
            await reload();
          }}
          onReplace={async (id, file) => {
            await replaceMaterialVersion(id, file);
            await reload();
          }}
          onLoadImpact={getMaterialImpact}
          onRemove={async (id) => {
            await removeMaterial(id);
            await reload();
          }}
          onDownload={downloadMaterial}
        />
      )}
    </TabState>
  );
}

/**
 * FC.TGAR.HDS & FC.TGAR.TDP — tab *Trợ giảng AI* của `SCR-03` (`SCR-TR-01` & `SCR-TR-02`).
 *
 * Toàn bộ phần luồng SSE, hạn mức và phiên nằm ở `useTutorChat`; ở đây nối
 * khung hội thoại với khung Trình xem PDF đối chiếu 2 cột (`PdfCitationViewer`).
 * Khi sinh viên bấm vào thẻ trích dẫn `[Tên tài liệu.pdf, trang X]`, khung
 * đối chiếu PDF mở ra ở bên phải (`45%` trên desktop, ngăn kéo toàn màn hình
 * trên mobile/tablet), tự động gọi `GET /tutor/classes/:classId/materials/:materialId/view`,
 * nhảy tới trang `X` và tô sáng đoạn văn bản nguồn (`quotedText`).
 */
function TutorTab({
  classId,
  ws,
  chat,
  onOpenDualPane,
}: {
  classId: string;
  ws: ClassWorkspace;
  chat: TutorChat;
  onOpenDualPane: (citation?: ChatCitation | null) => void;
}) {
  const materialsLoad = useCallback(() => listMaterials(classId), [classId]);
  const { data: materialsData } = useRemote<MaterialList>(materialsLoad);

  const allMaterials = materialsData?.groups?.flatMap((g) => g.materials) ?? [];
  const docs: LessonDoc[] = allMaterials.map((m) => ({
    id: m.id,
    name: m.fileName || m.title,
    pages: m.pageCount ? `Trang 1–${m.pageCount}` : undefined,
    kind: m.fileType === 'pdf' ? 'pdf' : 'code',
  }));

  const [selectedDocId, setSelectedDocId] = useState<string>('');
  useEffect(() => {
    if (docs.length > 0 && !selectedDocId) {
      setSelectedDocId(docs[0].id);
    }
  }, [docs, selectedDocId]);

  const indexedCount = allMaterials.filter((m) => m.indexingStatus === 'cho_lap_chi_muc').length;

  const firstTopic = materialsData?.groups?.find((g) => g.topicName);
  const chapterTitle = firstTopic
    ? `${firstTopic.topicCode ? firstTopic.topicCode + ': ' : ''}${firstTopic.topicName}`
    : `${ws.courseCode} · ${ws.courseName}`;

  // Tìm thẻ trích dẫn gần nhất trong lịch sử phiên hoặc tài liệu đang chọn ở cột trái.
  const latestCitation = (() => {
    for (let i = chat.messages.length - 1; i >= 0; i--) {
      const cs = chat.messages[i].citations;
      if (cs && cs.length > 0) return cs[0];
    }
    return null;
  })();

  const defaultCitation: ChatCitation | null = (() => {
    if (latestCitation) return latestCitation;
    const currentDoc = docs.find((d) => d.id === selectedDocId) ?? docs[0];
    if (currentDoc) {
      return {
        materialId: currentDoc.id,
        fileName: currentDoc.name,
        pageNumber: 1,
        label: `${currentDoc.name}, trang 1`,
      };
    }
    return null;
  })();

  const handleCitationClick = (_msg: ChatMessage, citation?: ChatCitation) => {
    const target = citation ?? _msg.citations?.[0] ?? latestCitation ?? defaultCitation;
    onOpenDualPane(target);
  };

  const handleTogglePdfSplit = () => {
    onOpenDualPane(latestCitation ?? defaultCitation);
  };

  return (
    <div className="flex h-[728px] w-full items-start gap-6">
      <LessonMaterialsCard
        chapterTitle={chapterTitle}
        docs={docs}
        selectedId={selectedDocId}
        onSelect={setSelectedDocId}
        indexedCount={indexedCount}
      />
      <TutorChatPanel
        sessionTitle={`Phiên hỏi đáp: ${ws.courseName} (${ws.classCode})`}
        messages={chat.messages}
        quota={chat.quota}
        streaming={chat.streaming}
        onSend={chat.send}
        onStop={chat.stop}
        onTogglePdfSplit={handleTogglePdfSplit}
        onCitationClick={handleCitationClick}
      />
    </div>
  );
}

function OutcomesTab({ courseId }: { courseId: string }) {
  const load = useCallback(() => listOutcomes(courseId), [courseId]);
  const { data, error, reload } = useRemote<OutcomeList>(load);

  const loadSyllabus = useCallback(() => getSyllabusStatus(courseId), [courseId]);
  const { data: syllabusData, reload: reloadSyllabus } = useRemote<SyllabusStatusResponse>(loadSyllabus);

  return (
    <TabState error={error} onRetry={() => void reload()}>
      {!data ? (
        <Loading what="chuẩn đầu ra" />
      ) : (
        <OutcomesPanel
          list={data}
          onCreate={async (input) => {
            await createOutcome(courseId, input);
            await reload();
          }}
          onUpdate={async (id, input) => {
            await updateOutcome(id, input);
            await reload();
          }}
          onHide={async (id) => {
            await hideOutcome(id);
            await reload();
          }}
          onShow={async (id) => {
            await showOutcome(id);
            await reload();
          }}
          onDelete={async (id) => {
            await deleteOutcome(id);
            await reload();
          }}
          syllabus={syllabusData?.syllabus ?? null}
          onUploadSyllabus={async (file) => {
            await uploadSyllabus(courseId, file);
            await reloadSyllabus();
          }}
          onRetrySyllabus={async (id) => {
            await retrySyllabus(id);
            await reloadSyllabus();
          }}
          onApproveSyllabus={async (id) => {
            await approveSyllabus(id);
            await reloadSyllabus();
            await reload();
          }}
          onReloadStatus={async () => {
            await reloadSyllabus();
          }}
        />
      )}
    </TabState>
  );
}

function TopicsTab({ courseId, courseName }: { courseId: string; courseName: string }) {
  const load = useCallback(() => listTopics(courseId), [courseId]);
  const { data, error, reload } = useRemote<TopicList>(load);

  return (
    <TabState error={error} onRetry={() => void reload()}>
      {!data ? (
        <Loading what="danh mục chương" />
      ) : (
        <CourseTopicsPanel
          courseCode={data.courseCode}
          courseName={courseName}
          canEdit={data.canEdit}
          atCapacity={data.atCapacity}
          topics={data.topics}
          onCreateTopic={async (input) => {
            await createTopic(courseId, input);
            await reload();
          }}
          onUpdateTopic={async (id, input) => {
            await updateTopic(id, input);
            await reload();
          }}
          onHideTopic={async (id) => {
            await hideTopic(id);
            await reload();
          }}
          onShowTopic={async (id) => {
            await showTopic(id);
            await reload();
          }}
          onReorderTopics={async (ids) => {
            await reorderTopics(courseId, ids);
            await reload();
          }}
          onDeleteTopic={async (id) => {
            await deleteTopic(id);
            await reload();
          }}
        />
      )}
    </TabState>
  );
}

function InstructorExamsTab({ classId }: { classId: string }) {
  const navigate = useNavigate();
  const load = useCallback(() => listInstructorExams(classId), [classId]);
  const { data, error, reload } = useRemote<InstructorExamOverview>(load);

  return (
    <TabState error={error} onRetry={() => void reload()}>
      {!data ? (
        <Loading what="danh sách đề trắc nghiệm" />
      ) : (
        <InstructorExamListPanel
          overview={data}
          onOpenQuizManager={() => navigate(`/classes/${classId}/quiz`)}
          onRefresh={() => void reload()}
        />
      )}
    </TabState>
  );
}

/**
 * Tab *Bài tập tự luận* của `SCR-03` — `FC.CBTL.TDB/LNB/KGC/CBD`.
 *
 * Danh sách nhúng trong tab như đề trắc nghiệm; mở MỘT bài cụ thể thì điều
 * hướng sang route riêng dưới `/classes/:classId/essays/...` (cùng cách
 * `InstructorExamsTab`/`StudentExamsTab` tách `/quiz` ra khỏi tab) để URL
 * chia sẻ được và nút Back của trình duyệt quay đúng về danh sách.
 */
function EssayTab({ classId, role }: { classId: string; role: 'instructor' | 'student' | 'admin' }) {
  const navigate = useNavigate();
  const load = useCallback(() => listAssignments(classId), [classId]);
  const { data, error, reload } = useRemote<{ assignments: EssayAssignment[] }>(load);

  if (role === 'admin') {
    return (
      <p className="rounded-lg border border-hust-subtle bg-white p-6 text-sm text-hust-secondary">
        Chỉ giảng viên phụ trách hoặc sinh viên ghi danh lớp mới thao tác được trên bài tập tự luận của lớp.
      </p>
    );
  }

  return (
    <TabState error={error} onRetry={() => void reload()}>
      {!data ? (
        <Loading what="bài tập tự luận" />
      ) : (
        <EssayAssignmentListPanel
          role={role}
          assignments={data.assignments}
          onRefresh={() => void reload()}
          onCreateAssignment={() => navigate(`/classes/${classId}/essays/new`)}
          onEditAssignment={(a) => navigate(`/classes/${classId}/essays/${a.id}/edit`)}
          onOpenGrading={(a) => navigate(`/classes/${classId}/essays/${a.id}/grade`)}
          onOpenStudentAssignment={(a) => navigate(`/classes/${classId}/essays/${a.id}`)}
        />
      )}
    </TabState>
  );
}

function StudentExamsTab({ classId }: { classId: string }) {
  const navigate = useNavigate();
  const location = useLocation();
  const notice =
    (location.state as { quizNotice?: string } | null)?.quizNotice ?? null;

  const load = useCallback(() => listPublishedExams(classId), [classId]);
  const { data, error, reload } = useRemote<{ exams: PublishedQuizExamItem[] }>(load);

  return (
    <TabState error={error} onRetry={() => void reload()}>
      {!data ? (
        <Loading what="danh sách đề kiểm tra" />
      ) : (
        <StudentExamListPanel
          exams={data.exams}
          notice={notice}
          onRefresh={() => void reload()}
          onStartOrContinueExam={(exam) => {
            navigate(
              `/classes/${classId}/quiz/exams/${exam.id}?title=${encodeURIComponent(exam.title)}`,
            );
          }}
          onViewResult={(exam) => {
            if (!exam.attemptId) return;
            navigate(
              `/classes/${classId}/quiz/exams/${exam.id}?attemptId=${encodeURIComponent(exam.attemptId)}&title=${encodeURIComponent(exam.title)}`,
            );
          }}
        />
      )}
    </TabState>
  );
}

export default function ClassWorkspaceRoute() {
  const { classId = '' } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const user = getCurrentUser();

  const [ws, setWs] = useState<ClassWorkspace | null>(null);
  const [error, setError] = useState<string | null>(null);
  const bell = useNotificationBox(0);

  const chat = useTutorChat(classId);
  const [dualPaneCitation, setDualPaneCitation] = useState<ChatCitation | null>(null);
  const [prefill, setPrefill] = useState<{ text: string; nonce: number } | null>(null);

  const isDualPane = Boolean(params.get('view') === 'dual-pane');

  useEffect(() => {
    let cancelled = false;
    setWs(null);
    setError(null);
    getClassWorkspace(classId)
      .then((w) => !cancelled && setWs(w))
      .catch((err) => {
        if (cancelled) return;
        // NL.01: người ngoài lớp bị đưa về Dashboard kèm thông báo, không dừng ở trang lỗi.
        if (err instanceof ApiError && err.code === 'E-LM-07' && user) {
          navigate(HOME[user.role], { replace: true, state: { notice: errorMessage('E-LM-07') } });
          return;
        }
        setError(apiErrorMessage(err));
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classId]);

  if (!user) return <Navigate to="/" replace />;

  if (error) {
    return (
      <div className="flex flex-col items-start gap-3 p-8">
        <p role="alert" className="text-sm text-hust-error">
          {error}
        </p>
        <button
          type="button"
          onClick={() => navigate(HOME[user.role])}
          className="rounded-md border border-hust-subtle bg-white px-3 py-1.5 text-xs font-medium hover:bg-hust-support"
        >
          Về danh sách lớp
        </button>
      </div>
    );
  }

  if (!ws) return <p className="p-8 text-sm text-hust-secondary">Đang tải không gian lớp học…</p>;

  if (isDualPane && ws && user) {
    return (
      <DualPaneCitationWorkspace
        classId={ws.id}
        courseCode={ws.courseCode}
        courseName={ws.courseName}
        sessionTitle={`Phiên hỏi đáp: ${ws.courseName} (${ws.classCode})`}
        userName={user.fullName}
        chat={chat}
        activeCitation={dualPaneCitation}
        onSelectCitation={(c) => setDualPaneCitation(c)}
        onBackToCourse={() => {
          setDualPaneCitation(null);
          setParams({ tab: 'tro-giang' }, { replace: true });
        }}
        prefillQuestion={prefill}
        onAskAboutPage={(text) => setPrefill({ text, nonce: Date.now() })}
      />
    );
  }

  const activeTab = params.get('tab') ?? ws.tabs[0]?.key ?? 'tong-quan';

  return (
    <ClassWorkspacePage
      ws={ws}
      activeTab={activeTab}
      onTabChange={(key) => setParams({ tab: key }, { replace: true })}
      userName={user.fullName}
      homeHref={HOME[user.role]}
      bell={<NotificationBell {...bell} />}
      panels={{
        'tai-lieu': <MaterialsTab classId={ws.id} />,
        'danh-muc-chuong': <TopicsTab courseId={ws.courseId} courseName={ws.courseName} />,
        'chuan-dau-ra': <OutcomesTab courseId={ws.courseId} />,
        // NOTE (brief gửi Antigravity, `anti/2026-11-30-07-fe-can-lam-danh-sach-de-giang-vien.md`):
        // thay khối thẻ tĩnh dưới đây bằng bảng danh sách đề thật, dùng
        // `listInstructorExams(classId)` (đã có sẵn ở `fe/src/api/quiz.ts`) — nối
        // `useRemote` + component mới ngay trong nhánh `instructor` này, giữ nguyên
        // nút "Mở quản lý trắc nghiệm" phía trên bảng để vẫn vào được màn tạo/duyệt cũ.
        'de-trac-nghiem':
          user.role === 'instructor' ? (
            <InstructorExamsTab classId={ws.id} />
          ) : user.role === 'student' ? (
            <StudentExamsTab classId={ws.id} />
          ) : (
            <p className="rounded-lg border border-hust-subtle bg-white p-6 text-sm text-hust-secondary">
              Chỉ giảng viên phụ trách hoặc sinh viên ghi danh lớp mới thao tác được trên đề trắc nghiệm của lớp.
            </p>
          ),
        'bai-tu-luan': <EssayTab classId={ws.id} role={user.role} />,
        'tro-giang': (
          <TutorTab
            classId={ws.id}
            ws={ws}
            chat={chat}
            onOpenDualPane={(c) => {
              setDualPaneCitation(c ?? null);
              setParams({ tab: 'tro-giang', view: 'dual-pane' }, { replace: true });
            }}
          />
        ),
        'lo-trinh':
          user.role === 'student' ? (
            <PathPage
              classId={ws.id}
              tutorAvailable={ws.tabs.some((t) => t.key === 'tro-giang')}
              chat={chat}
              onGoToExams={() => setParams({ tab: 'de-trac-nghiem' }, { replace: true })}
            />
          ) : (
            <p className="rounded-lg border border-hust-subtle bg-white p-6 text-sm text-hust-secondary">
              Lộ trình học tập cá nhân hóa chỉ áp dụng cho sinh viên ghi danh trong lớp học phần.
            </p>
          ),
      }}
    />
  );
}
