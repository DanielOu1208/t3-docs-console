import type { RuntimeRequestId } from "@t3tools/contracts/baseSchemas";

import type { MessagesTimelineRow } from "../components/chat/MessagesTimeline.logic";
import type { WorkLogEntry } from "../session-logic";
import { DOCS_CONSOLE } from "./console";

/** How a row splits between the page and the comments beside it. */
export interface DocsLayout {
  /** Rows shown as comments at this row's height. */
  readonly comments: ReadonlyArray<MessagesTimelineRow>;
  /** Pending approvals: a suggested insertion on the page and a card beside it. */
  readonly approvals: ReadonlyArray<RuntimeRequestId>;
  /** Whether the row also shows its own content on the page. */
  readonly page: boolean;
  /** The agent is writing here. */
  readonly cursor: boolean;
}

interface FoldOptions {
  readonly openLogs: ReadonlySet<string>;
  readonly pending: ReadonlySet<RuntimeRequestId>;
  readonly working: boolean;
}

const EMPTY: ReadonlyArray<MessagesTimelineRow> = [];
const pendingRequest = (entry: WorkLogEntry, pending: ReadonlySet<RuntimeRequestId>) => {
  const item = entry.projectedItem?.item;
  return item?.type === "approval_request" && pending.has(item.requestId) ? item.requestId : null;
};

function isComment(row: MessagesTimelineRow): boolean {
  switch (row.kind) {
    case "work":
      return (
        !row.isExpandedToolGroup &&
        row.groupedEntries.every(
          (entry) => entry.questionAnswer === undefined && entry.itemType !== "user_input_request",
        )
      );
    case "work-live":
    case "work-toggle":
    case "thinking":
      return true;
    case "turn-fold":
      return !row.expanded;
    case "working":
      return row.compacting === true;
    case "event":
      return row.projectedItem.item.type === "subagent";
    default:
      return false;
  }
}

const canCarry = (row: MessagesTimelineRow) =>
  (row.kind === "message" && row.message.role === "assistant") ||
  row.kind === "assistant-meta" ||
  (row.kind === "work" && row.isExpandedToolGroup);

const builtRows = new WeakMap<MessagesTimelineRow, MessagesTimelineRow>();

/** Keeps a row's identity while its layout holds, so the list does not draw it again. */
function withLayout(row: MessagesTimelineRow, layout: DocsLayout): MessagesTimelineRow {
  const known = builtRows.get(row);
  const old = known?.docsLayout;
  if (
    known !== undefined &&
    old !== undefined &&
    old.page === layout.page &&
    old.cursor === layout.cursor &&
    old.comments.length === layout.comments.length &&
    old.comments.every((comment, index) => comment === layout.comments[index]) &&
    old.approvals.join() === layout.approvals.join()
  ) {
    return known;
  }
  const next = { ...row, docsLayout: layout };
  builtRows.set(row, next);
  return next;
}

function fold(rows: ReadonlyArray<MessagesTimelineRow>, options: FoldOptions) {
  const result: MessagesTimelineRow[] = [];
  let comments: MessagesTimelineRow[] = [];
  let status: MessagesTimelineRow | null = null;
  const put = (
    row: MessagesTimelineRow,
    page: boolean,
    approvals: ReadonlyArray<RuntimeRequestId> = [],
  ) => {
    result.push(withLayout(row, { comments, approvals, page, cursor: false }));
    comments = [];
  };
  const flush = () => {
    const last = comments.at(-1);
    if (last !== undefined) put(last, false);
  };
  for (const row of rows) {
    if (row.kind === "working" && row.compacting !== true) {
      status = row;
      continue;
    }
    if (row.kind === "work" || row.kind === "work-live") {
      const entries = row.kind === "work" ? row.groupedEntries : [row.entry];
      const approvals = entries.flatMap((entry) => pendingRequest(entry, options.pending) ?? []);
      if (approvals.length > 0) {
        const rest = row.groupedEntries.filter(
          (entry) => pendingRequest(entry, options.pending) === null,
        );
        if (rest.length > 0) comments.push({ ...row, groupedEntries: rest });
        put(row, false, approvals);
        continue;
      }
    }
    if (isComment(row)) {
      comments.push(row);
      if (row.kind === "work" && options.openLogs.has(row.id)) put(row, true);
    } else if (canCarry(row)) {
      put(row, true);
    } else {
      flush();
      result.push(row);
    }
  }
  flush();
  const last = result.at(-1);
  if (options.working && last !== undefined) {
    if (last.docsLayout !== undefined) {
      result[result.length - 1] = withLayout(last, { ...last.docsLayout, cursor: true });
    } else if (status !== null) {
      result.push(
        withLayout(status, { comments: EMPTY, approvals: [], page: false, cursor: true }),
      );
    }
  }
  return result;
}

const folded = new WeakMap<
  ReadonlyArray<MessagesTimelineRow>,
  { readonly key: string; readonly rows: MessagesTimelineRow[] }
>();

/** Moves the agent's steps out of the page and into comments beside the text that follows them. */
export function foldDocsRows(
  rows: ReadonlyArray<MessagesTimelineRow>,
  options: FoldOptions,
): MessagesTimelineRow[] {
  if (!DOCS_CONSOLE) return rows as MessagesTimelineRow[];
  // The list compares its data by identity, so equal input must give the same array back.
  const key = JSON.stringify([[...options.openLogs], [...options.pending], options.working]);
  const known = folded.get(rows);
  if (known?.key === key) return known.rows;
  const next = fold(rows, options);
  folded.set(rows, { key, rows: next });
  return next;
}
