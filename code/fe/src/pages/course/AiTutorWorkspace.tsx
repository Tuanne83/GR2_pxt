import { useState } from 'react';
import { CourseHeader, type CourseTabId } from '@/components/course/CourseHeader';
import {
  CourseTopicsPanel,
  type CourseTopicsPanelProps,
} from '@/components/course/CourseTopicsPanel';
import { LessonMaterialsCard, type LessonDoc } from '@/components/tutor/LessonMaterialsCard';
import { TutorChatPanel, type ChatMessage } from '@/components/tutor/TutorChatPanel';

// Dữ liệu mẫu — chờ API (src/api do Claude Code phụ trách)
const DOCS: LessonDoc[] = [
  { id: 'd1', name: 'Slide_Chuong4_BST.pdf', pages: 'Trang 12–28', kind: 'pdf' },
  { id: 'd2', name: 'Giao_trinh_CTDL_GT_Chuong4.pdf', pages: 'Trang 45–60', kind: 'pdf' },
  { id: 'd3', name: 'Vi_du_AVL_Tree.cpp', kind: 'code' },
];

const INITIAL_MESSAGES: ChatMessage[] = [
  { id: 'm1', role: 'student', text: 'Vì sao thao tác xoay cây AVL có độ phức tạp O(1)?' },
  {
    id: 'm2',
    role: 'ai',
    sourceDoc: 'Slide_Chuong4_BST.pdf',
    sourceDocId: 'd1',
    text: 'Thao tác xoay cây trong AVL Tree (xoay đơn LL/RR hoặc xoay kép LR/RL) luôn có độ phức tạp thời gian là O(1) vì chỉ cập nhật lại 3 liên kết con trỏ...',
    citation: 'Slide_Chuong4_BST.pdf [Trang 18, Mục 4.3]',
  },
];

export interface AiTutorWorkspaceProps {
  defaultTab?: CourseTabId;
  /** Props truyền xuống khu vực Danh mục chương môn học (FC.LMSC.DMC) trên tab Tài liệu & Bài giảng */
  topicsProps?: CourseTopicsPanelProps;
}

/** SCR-03 — Không gian lớp học phần: Trợ giảng AI (RAG) & Danh mục chương môn học (FC.LMSC.DMC) */
export default function AiTutorWorkspace({
  defaultTab = 'tutor',
  topicsProps,
}: AiTutorWorkspaceProps = {}) {
  const [tab, setTab] = useState<CourseTabId>(defaultTab);
  const [selectedDoc, setSelectedDoc] = useState(DOCS[0].id);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [pdfSplit, setPdfSplit] = useState(false);

  const handleSend = (text: string) =>
    setMessages((prev) => [
      ...prev,
      { id: typeof crypto?.randomUUID === 'function' ? crypto.randomUUID() : `m-${Date.now()}`, role: 'student', text },
    ]);

  const handleCitationClick = (msg: ChatMessage) => {
    if (msg.sourceDocId) setSelectedDoc(msg.sourceDocId);
    setPdfSplit(true);
  };

  return (
    <div className="flex min-h-screen flex-col bg-hust-page font-sans">
      <CourseHeader
        courseCode="CS101"
        courseName="Cấu trúc Dữ liệu & Giải thuật"
        semester="Học kỳ 2025.2"
        classCode="148290"
        progress={68}
        userName="Tuấn Phạm"
        pendingAssignments={2}
        activeTab={tab}
        onTabChange={(t) => setTab(t as CourseTabId)}
      />
      <main
        id={`course-panel-${tab}`}
        role="tabpanel"
        aria-labelledby={`course-tab-${tab}`}
        className="flex min-h-[776px] flex-1 gap-6 px-10 py-6"
      >
        {tab === 'tutor' ? (
          <>
            <LessonMaterialsCard
              chapterTitle="Chương 4: Cây nhị phân tìm kiếm (BST)"
              docs={DOCS}
              selectedId={selectedDoc}
              onSelect={setSelectedDoc}
              indexedCount={DOCS.length}
            />
            <TutorChatPanel
              sessionTitle="Phiên hỏi đáp: Độ phức tạp thao tác xoay cây AVL"
              messages={messages}
              onSend={handleSend}
              pdfSplit={pdfSplit}
              onTogglePdfSplit={() => setPdfSplit((v) => !v)}
              onCitationClick={handleCitationClick}
            />
          </>
        ) : tab === 'materials' ? (
          <CourseTopicsPanel
            courseCode="IT3080"
            courseName="Mạng máy tính"
            {...topicsProps}
          />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-lg border border-hust-subtle bg-white p-10 text-center">
            <p className="text-sm font-semibold text-hust-ink">Phân hệ này đang được cập nhật thiết kế Figma</p>
            <button
              type="button"
              onClick={() => setTab('tutor')}
              className="rounded-md bg-hust-action px-3.5 py-2 text-xs font-medium text-white hover:opacity-90"
            >
              Quay lại Trợ giảng AI (RAG)
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
