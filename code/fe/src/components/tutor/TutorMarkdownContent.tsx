import { Children, useMemo, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import type { ChatCitation } from './TutorChatPanel';
import pinIcon from '@/assets/tutor/pin.svg';

export interface TutorMarkdownContentProps {
  text: string;
  streaming?: boolean;
  citations?: ChatCitation[];
  onCitationClick?: (citation: ChatCitation) => void;
  className?: string;
}

function renderInlineCitations(
  text: string,
  citations?: ChatCitation[],
  onCitationClick?: (citation: ChatCitation) => void,
): ReactNode[] {
  const regex = /\[([^,\]]+?),\s*trang\s*(\d+)\]/g;
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const fileName = match[1].trim();
    const pageNumber = parseInt(match[2], 10);
    const matchedCitation = citations?.find(
      (c) =>
        (c.fileName.toLowerCase() === fileName.toLowerCase() ||
          fileName.toLowerCase().includes(c.fileName.toLowerCase()) ||
          c.fileName.toLowerCase().includes(fileName.toLowerCase())) &&
        c.pageNumber === pageNumber,
    ) ?? {
      materialId: fileName,
      fileName,
      pageNumber,
      label: `${fileName}, trang ${pageNumber}`,
    };

    nodes.push(
      <button
        key={`cite-${match.index}-${fileName}-${pageNumber}`}
        type="button"
        onClick={() => onCitationClick?.(matchedCitation)}
        className="mx-1 inline-flex items-center gap-1 rounded border border-hust-line bg-white px-1.5 py-0.5 text-[11px] font-medium leading-4 text-hust-action outline-none hover:bg-hust-support focus-visible:shadow-[0_0_0_2px_rgba(24,24,27,0.15)]"
      >
        <img src={pinIcon} alt="" className="size-2.5 shrink-0" />
        <span>
          {fileName}, trang {pageNumber}
        </span>
      </button>,
    );

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function transformChildren(
  children: ReactNode,
  citations?: ChatCitation[],
  onCitationClick?: (citation: ChatCitation) => void,
): ReactNode {
  return Children.map(children, (child) => {
    if (typeof child === 'string') {
      return renderInlineCitations(child, citations, onCitationClick);
    }
    return child;
  });
}

/**
 * Render nội dung trả lời của Trợ giảng AI dùng thư viện `react-markdown` chuẩn
 * và tự động chuyển đổi các thẻ trích dẫn dạng `[Tên tài liệu.pdf, trang X]` thành
 * inline reference tương tác có thể bấm để đối chiếu tài liệu PDF.
 */
export function TutorMarkdownContent({
  text,
  streaming = false,
  citations,
  onCitationClick,
  className = '',
}: TutorMarkdownContentProps) {
  const components = useMemo(
    () => ({
      p: ({ children }: { children?: ReactNode }) => (
        <p className="whitespace-pre-wrap">{transformChildren(children, citations, onCitationClick)}</p>
      ),
      li: ({ children }: { children?: ReactNode }) => (
        <li className="pl-0.5">{transformChildren(children, citations, onCitationClick)}</li>
      ),
      ul: ({ children }: { children?: ReactNode }) => (
        <ul className="list-disc space-y-1 pl-5">{children}</ul>
      ),
      ol: ({ children }: { children?: ReactNode }) => (
        <ol className="list-decimal space-y-1 pl-5">{children}</ol>
      ),
      strong: ({ children }: { children?: ReactNode }) => (
        <strong className="font-semibold text-hust-ink">
          {transformChildren(children, citations, onCitationClick)}
        </strong>
      ),
      em: ({ children }: { children?: ReactNode }) => (
        <em className="italic">{transformChildren(children, citations, onCitationClick)}</em>
      ),
      code: ({ children }: { children?: ReactNode }) => (
        <code className="rounded border border-hust-line bg-hust-support px-1.5 py-0.5 font-mono text-[12px] text-hust-ink">
          {children}
        </code>
      ),
      blockquote: ({ children }: { children?: ReactNode }) => (
        <blockquote className="border-l-2 border-hust-line pl-3 italic text-hust-secondary">
          {transformChildren(children, citations, onCitationClick)}
        </blockquote>
      ),
    }),
    [citations, onCitationClick],
  );

  if (!text) {
    return streaming ? (
      <span
        aria-hidden
        className="inline-block h-3.5 w-[2px] animate-pulse bg-hust-action align-text-bottom"
      />
    ) : null;
  }

  return (
    <div className={`space-y-2.5 text-[13px] leading-[22px] text-hust-ink ${className}`}>
      <ReactMarkdown components={components}>{text}</ReactMarkdown>
      {streaming && (
        <span
          aria-hidden
          className="ml-0.5 inline-block h-3.5 w-[2px] animate-pulse bg-hust-action align-text-bottom"
        />
      )}
    </div>
  );
}

export default TutorMarkdownContent;
