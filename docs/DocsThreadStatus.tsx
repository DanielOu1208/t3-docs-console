import type { SidebarTopStatusKind } from "../components/Sidebar.logic";
import { DocsSpinner } from "./DocsSpinner";

type TopStatusIconKind = SidebarTopStatusKind | "action" | "connection" | "goal";
export type DocsRowTone = "hold" | "run" | "ok" | "off";

const TONE: Partial<Record<TopStatusIconKind, DocsRowTone>> = {
  approval: "hold",
  input: "hold",
  action: "hold",
  request: "hold",
  failed: "hold",
  limited: "hold",
  working: "run",
  goal: "run",
  done: "ok",
  woke: "ok",
};

const SHORT: Partial<Record<TopStatusIconKind, string>> = {
  approval: "Review",
  input: "Question",
  action: "Question",
  request: "Question",
  failed: "Error",
  limited: "Limit",
  working: "Working",
  goal: "Working",
  waiting: "Waiting",
  done: "New",
  woke: "Woke",
};

export function docsRowTone(icon: TopStatusIconKind | undefined): DocsRowTone {
  return (icon === undefined ? undefined : TONE[icon]) ?? "off";
}

/** The label at the end of a thread row. The row label carries the full status. */
export function DocsStatusChip({
  icon,
  label,
}: {
  readonly icon: TopStatusIconKind;
  readonly label: string;
}) {
  if (docsRowTone(icon) === "run") {
    return <DocsSpinner label={label} />;
  }
  return (
    <span className="docs-row-chip" data-tone={docsRowTone(icon)}>
      {SHORT[icon] ?? label}
    </span>
  );
}
