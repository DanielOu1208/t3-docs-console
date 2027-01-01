import type { TimelineRow } from "../components/chat/timelineRowContext";
import { TimelineRowCtx } from "../components/chat/timelineRowContext";
import { Fragment, use, useLayoutEffect, useRef, type ReactNode } from "react";

import type { PendingApproval } from "../session-logic";
import { helperAnimal } from "./agents";
import { DOCS_CONSOLE } from "./console";
import { DocsMainChat } from "./DocsSlot";
import { DocsCommentHead, DocsStepRowCard, isStepRow } from "./DocsStepCard";
import { DocsSuggestedText, DocsSuggestionCard } from "./DocsSuggestion";
import { listDocsRows, trackDocsBox } from "./docsFloat";
import { commentTime } from "./docsTime";
import { DocsTodo } from "./DocsTodo";

function DocsGrid({
  id,
  comments,
  children,
}: {
  readonly id?: string;
  readonly comments: ReactNode;
  readonly children: ReactNode;
}) {
  return (
    <div className="docs-grid" data-docs-grid={id}>
      {comments === null ? null : (
        <div ref={trackDocsBox} className="docs-comments">
          {comments}
        </div>
      )}
      <div ref={trackDocsBox} className="docs-page">
        {children}
      </div>
    </div>
  );
}

/** Sits after the last row and keeps room for comments that hang below it. */
export function DocsCommentRoom({ rows }: { readonly rows: ReadonlyArray<TimelineRow> }) {
  const ref = useRef<HTMLDivElement>(null);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- places the comments from sizes only the browser knows
  useLayoutEffect(
    () => (ref.current === null ? undefined : listDocsRows(ref.current, rows)),
    [rows],
  );
  return <div ref={ref} aria-hidden />;
}

/** Approvals the timeline has no row for yet. */
export function DocsApprovals({
  approvals,
}: {
  readonly approvals: ReadonlyArray<PendingApproval>;
}) {
  return (
    <DocsGrid
      comments={approvals.map((approval) => (
        <DocsSuggestionCard key={approval.requestId} approval={approval} />
      ))}
    >
      {approvals.map((approval) => (
        <DocsSuggestedText key={approval.requestId} approval={approval} />
      ))}
    </DocsGrid>
  );
}

/** Steps in a row make one comment, and each helper agent gets its own. */
function groupComments(
  rows: ReadonlyArray<TimelineRow>,
): ReadonlyArray<ReadonlyArray<TimelineRow>> {
  const groups: TimelineRow[][] = [];
  for (const row of rows) {
    const last = groups.at(-1);
    if (last === undefined || row.kind === "event" || last[0]?.kind === "event") groups.push([row]);
    else last.push(row);
  }
  return groups;
}

/** One timeline row, split between the page and the comments beside it. */
export function DocsRow({
  row,
  renderComment,
  children,
}: {
  readonly row: TimelineRow;
  /** Draws the rows whose content belongs to the timeline itself. */
  readonly renderComment: (row: Extract<TimelineRow, { kind: "turn-fold" | "event" }>) => ReactNode;
  readonly children: ReactNode;
}) {
  const { pendingApprovals } = use(TimelineRowCtx);
  const main = use(DocsMainChat);
  if (!DOCS_CONSOLE) return children;
  const layout = row.docsLayout;
  if (layout === undefined) {
    return (
      <DocsGrid id={row.id} comments={null}>
        {children}
      </DocsGrid>
    );
  }
  const approvals = layout.approvals.flatMap((id) => pendingApprovals.get(id) ?? []);
  const comments = groupComments(layout.comments).map((group) => {
    const [first] = group;
    if (first === undefined) return null;
    if (first.kind === "event") {
      return (
        <div key={first.id} className="docs-card docs-helper">
          <DocsCommentHead
            animal={helperAnimal(first.projectedItem.item.id)}
            when={commentTime(first.createdAt)}
          />
          {renderComment(first)}
        </div>
      );
    }
    const live = layout.cursor && approvals.length === 0 && group.includes(layout.comments.at(-1)!);
    return (
      <div
        key={first.id}
        className="docs-card"
        data-live={live ? "" : undefined}
        data-tight={!layout.cursor && group.every(isStepRow) ? "" : undefined}
      >
        <DocsCommentHead
          when={live ? "Now" : first.createdAt === null ? "" : commentTime(first.createdAt)}
        />
        {group.map((comment) => (
          <Fragment key={comment.id}>
            {comment.kind === "turn-fold" ? (
              renderComment(comment)
            ) : isStepRow(comment) ? (
              <DocsStepRowCard row={comment} />
            ) : null}
          </Fragment>
        ))}
      </div>
    );
  });
  const todo = layout.cursor && main;
  const writesText =
    layout.page && row.kind === "message" && row.message.text.trim() !== "" && layout.cursor;
  return (
    <div data-docs-cursor={writesText ? "" : undefined}>
      <DocsGrid
        id={row.id}
        comments={
          comments.length + approvals.length === 0 && !todo ? null : (
            <>
              {comments}
              {approvals.map((approval) => (
                <DocsSuggestionCard key={approval.requestId} approval={approval} />
              ))}
              {todo ? <DocsTodo /> : null}
            </>
          )
        }
      >
        {layout.page ? children : null}
        {approvals.map((approval) => (
          <DocsSuggestedText key={approval.requestId} approval={approval} />
        ))}
        {layout.cursor && !writesText && approvals.length === 0 ? (
          <p className="docs-writing">
            <span aria-hidden className="docs-cursor" />
          </p>
        ) : null}
      </DocsGrid>
    </div>
  );
}
