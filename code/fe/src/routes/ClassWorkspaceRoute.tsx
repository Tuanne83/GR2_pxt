import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import ClassWorkspacePage from '@/pages/course/ClassWorkspacePage';
import { MaterialsPanel } from '@/components/course/MaterialsPanel';
import { OutcomesPanel } from '@/components/course/OutcomesPanel';
import { CourseTopicsPanel } from '@/components/course/CourseTopicsPanel';
import { NotificationBell } from '@/components/layout/NotificationBell';
import { getCurrentUser, type UserRole } from '@/api/auth';
import { ApiError } from '@/api/client';
import { errorMessage } from '@/api/errors';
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
  createOutcome,
  deleteOutcome,
  hideOutcome,
  listOutcomes,
  showOutcome,
  updateOutcome,
  type OutcomeList,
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
import { TutorChatPanel } from '@/components/tutor/TutorChatPanel';
import { useTutorChat } from '@/lib/useTutorChat';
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
 * FC.TGAR.HDS — tab *Trợ giảng AI* của `SCR-03`.
 *
 * Toàn bộ phần luồng SSE, hạn mức và phiên nằm ở `useTutorChat`; ở đây chỉ nối
 * dây. KHÔNG bọc `TabState`: tab này không "nạp dữ liệu rồi hiện" — nó mở sẵn
 * khung hội thoại rỗng, lỗi (nếu có) hiện ngay trong bong bóng trả lời kèm mã
 * nghiệp vụ, đúng như `NL.02`–`NL.04` mô tả.
 *
 * Nút *Mở rộng 2 cột trích dẫn PDF* cố ý KHÔNG truyền: `FC.TGAR.TDP` (mở đúng
 * trang tài liệu) chưa có backend, nên nút đó sẽ ẩn thay vì bấm vào không có
 * gì xảy ra.
 */
function TutorTab({ classId, tenLop }: { classId: string; tenLop: string }) {
  const chat = useTutorChat(classId);
  return (
    <div className="flex min-h-[560px] flex-1 flex-col">
      <TutorChatPanel
        sessionTitle={`Trợ giảng ảo — ${tenLop}`}
        messages={chat.messages}
        quota={chat.quota}
        streaming={chat.streaming}
        onSend={chat.send}
        onStop={chat.stop}
      />
    </div>
  );
}

function OutcomesTab({ courseId }: { courseId: string }) {
  const load = useCallback(() => listOutcomes(courseId), [courseId]);
  const { data, error, reload } = useRemote<OutcomeList>(load);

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

export default function ClassWorkspaceRoute() {
  const { classId = '' } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const user = getCurrentUser();

  const [ws, setWs] = useState<ClassWorkspace | null>(null);
  const [error, setError] = useState<string | null>(null);
  const bell = useNotificationBox(0);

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
        'tro-giang': <TutorTab classId={ws.id} tenLop={`${ws.classCode} · ${ws.name}`} />,
      }}
    />
  );
}
