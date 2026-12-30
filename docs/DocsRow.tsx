import type { TimelineRow } from "../components/chat/timelineRowContext";
import { TimelineRowCtx } from "../components/chat/timelineRowContext";
import { Fragment, use, type ReactNode } from "react";

import type { PendingApproval } from "../session-logic";
import { helperAnimal } from "./agents";
import { DOCS_CONSOLE } from "./console";
import { DocsIcon } from "./DocsIcon";
import { DocsMainChat } from "./DocsSlot";
import { DocsCommentHead, DocsStepRowCard, isStepRow } from "./DocsStepCard";
import { DocsSuggestedText, DocsSuggestionCard } from "./DocsSuggestion";
import { useDocsStore } from "./docsStore";
import { commentTime } from "./docsTime";

/** The agent's to-do list as a checklist, right where it is writing. */
function DocsChecklist() {
  const plan = useDocsStore((state) => state.stage?.plan);
  if (plan == null || plan.steps.length === 0) return null;
  return (
    <ul className="docs-checklist" aria-label="To-do list">
      {plan.steps.map((step) => (
        <li key={step.id} data-state={step.status}>
          <DocsIcon name={step.status === "completed" ? "check_box" : "check_box_outline_blank"} />
          <span dir="auto">{step.text}</span>
        </li>
      ))}
    </ul>
  );
}

function DocsGrid({
  comments,
  children,
}: {
  readonly comments: ReactNode;
  readonly children: ReactNode;
}) {
  return (
    <div className="docs-grid">
      {comments === null ? null : <div className="docs-comments">{comments}</div>}
      <div className="docs-page">{children}</div>
    </div>
  );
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
  if (layout === undefined) return <DocsGrid comments={null}>{children}</DocsGrid>;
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
      <div key={first.id} className="docs-card" data-live={live ? "" : undefined}>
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
  const writesText =
    layout.page && row.kind === "message" && row.message.text.trim() !== "" && layout.cursor;
  return (
    <div data-docs-cursor={writesText ? "" : undefined}>
      <DocsGrid
        comments={
          comments.length + approvals.length === 0 ? null : (
            <>
              {comments}
              {approvals.map((approval) => (
                <DocsSuggestionCard key={approval.requestId} approval={approval} />
              ))}
            </>
          )
        }
      >
        {layout.page ? children : null}
        {approvals.map((approval) => (
          <DocsSuggestedText key={approval.requestId} approval={approval} />
        ))}
        {layout.cursor && main ? <DocsChecklist /> : null}
        {layout.cursor && !writesText && approvals.length === 0 ? (
          <p className="docs-writing">
            <span aria-hidden className="docs-cursor" />
          </p>
        ) : null}
      </DocsGrid>
    </div>
  );
}
