import { resolveUserMessagePresentation } from "@t3tools/client-runtime/user-message";
import type { ReactNode } from "react";

import type { TimelineRow } from "../components/chat/timelineRowContext";
import { DOCS_CONSOLE } from "./console";

const LONG_HEADING = 160;

function sender(row: Extract<TimelineRow, { kind: "message" }>): string | null {
  const { attribution, guestName } = resolveUserMessagePresentation(row.message);
  if (attribution === "guest") return guestName ?? "Guest";
  if (attribution === "agent") return "Another document";
  if (attribution === "automation") return "Automation";
  return attribution === "t3code" ? "T3 Code" : null;
}

/** Your message as a heading. A long one starts smaller, so it does not fill the page. */
export function DocsHeadingMessage({
  row,
  children,
}: {
  readonly row: Extract<TimelineRow, { kind: "message" }>;
  readonly children: ReactNode;
}) {
  if (!DOCS_CONSOLE) return children;
  const first = row.message.text.trimStart().split("\n", 1)[0] ?? "";
  const from = sender(row);
  return (
    <div className="docs-heading" data-long={first.length > LONG_HEADING ? "" : undefined}>
      {from === null ? null : <p className="docs-from">From: {from}</p>}
      {children}
    </div>
  );
}
