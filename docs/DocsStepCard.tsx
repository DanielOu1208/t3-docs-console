import { use, type ReactNode } from "react";

import { TimelineRowCtx, type TimelineRow } from "../components/chat/timelineRowContext";
import { useNowSecond } from "../hooks/useNowSecond";
import type { WorkLogEntry } from "../session-logic";
import { ANIMAL_NAME, failedWords, MAIN_ANIMAL, verbWords, type Animal } from "./agents";
import { DocsAvatar } from "./DocsAvatar";
import { DocsIcon } from "./DocsIcon";
import { DocsSpinner } from "./DocsSpinner";
import { useDocsStore } from "./docsStore";
import {
  summarizeDocsSteps,
  type DocsLine,
  type DocsPhase,
  type DocsStepSummary,
} from "./docsStepLines";
import { shortTime } from "./docsTime";
import type { IconName } from "./icons";

const SHOWN_TARGETS = 3;

export function DocsCommentHead({
  animal = MAIN_ANIMAL,
  when,
  children,
}: {
  readonly animal?: Animal;
  readonly when: ReactNode;
  readonly children?: ReactNode;
}) {
  return (
    <div className="docs-who">
      <DocsAvatar animal={animal} />
      <div>
        <b>{ANIMAL_NAME[animal]}</b>
        <small>{when}</small>
      </div>
      {children}
    </div>
  );
}

function StepLine({
  icon,
  tone,
  brief = false,
  children,
}: {
  readonly icon: IconName | "spinner";
  readonly tone?: "bad" | undefined;
  /** Keeps a long thought to one line. */
  readonly brief?: boolean;
  readonly children: ReactNode;
}) {
  return (
    <span className="docs-step" data-tone={tone} data-brief={brief ? "" : undefined}>
      {icon === "spinner" ? <DocsSpinner /> : <DocsIcon name={icon} />}
      <span>{children}</span>
    </span>
  );
}

function EndedLine({ line }: { readonly line: DocsLine }) {
  const words = verbWords(line.verb);
  const shown = line.targets.slice(0, SHOWN_TARGETS);
  const more = line.targets.length - shown.length;
  const [added, removed] = line.note?.startsWith("+") ? line.note.split(" ") : [];
  return (
    <StepLine
      icon={line.allFailed ? "error" : line.stopped ? "block" : words.icon}
      tone={line.allFailed ? "bad" : undefined}
    >
      {line.stopped
        ? `Stopped while ${words.present.toLowerCase()}`
        : line.allFailed
          ? failedWords(line.verb)
          : words.past}{" "}
      <b data-code={line.verb === "RUN" || line.verb === "TEST" ? "" : undefined}>
        {shown.join(", ")}
      </b>
      {more > 0 ? ` and ${more} more` : null}
      {added !== undefined ? (
        <>
          {" "}
          <ins>{added}</ins> <del>{removed}</del>
        </>
      ) : line.note === null ? null : (
        <>
          . <b>{line.note}</b>
        </>
      )}
      {line.failure === null ? null : (
        <>
          . <b data-bad>{line.failure}</b>
        </>
      )}
    </StepLine>
  );
}

function OpenLine({ step }: { readonly step: NonNullable<DocsStepSummary["open"]> }) {
  const seconds = Math.max(0, Math.floor((useNowSecond() - Date.parse(step.startedAt)) / 1000));
  return (
    <StepLine icon="spinner">
      {verbWords(step.verb).present}{" "}
      <b data-code={step.verb === "RUN" || step.verb === "TEST" ? "" : undefined}>{step.target}</b>
      {step.others > 0 ? ` and ${step.others} more` : null} <time>{shortTime(seconds)}</time>
    </StepLine>
  );
}

/** What the agent did in one go, as lines of a comment. A click shows the full log on the page. */
export function DocsStepCard({
  entries,
  phase = "ended",
  label,
  note,
  expanded,
  onToggle,
}: {
  readonly entries: ReadonlyArray<WorkLogEntry>;
  readonly phase?: DocsPhase;
  /** What a screen reader calls the comment. */
  readonly label: string;
  readonly note?: string | undefined;
  readonly expanded: boolean;
  readonly onToggle: (() => void) | null;
}) {
  const { lines, open } = summarizeDocsSteps(entries, phase);
  const live = phase === "live";
  const empty = lines.length === 0 && (open === null || phase === "held");
  // The suggestion right below already says what the agent waits to do.
  if (empty && phase === "held") return null;
  const asking = live && entries.at(-1)?.itemType === "user_input_request";
  const body = (
    <span>
      {lines.map((line) => (
        <EndedLine key={`${line.verb} ${line.stopped}`} line={line} />
      ))}
      {open === null || phase === "held" ? null : <OpenLine key={open.id} step={open} />}
      {empty ? (
        <StepLine icon={asking ? "comment" : live ? "spinner" : "psychology"} brief>
          {asking ? "Has a question for you" : label}
        </StepLine>
      ) : null}
      {note === undefined && !expanded ? null : (
        <span className="docs-card-foot">
          {note === undefined ? <span /> : <span>{note}</span>}
          {onToggle === null ? null : <u>{expanded ? "Hide the full log" : "See the full log"}</u>}
        </span>
      )}
    </span>
  );
  const props = { className: "docs-lines" };
  return onToggle === null ? (
    <div {...props}>{body}</div>
  ) : (
    <button
      type="button"
      {...props}
      aria-label={label}
      aria-expanded={expanded}
      data-scroll-anchor-ignore
      onClick={onToggle}
    >
      {body}
    </button>
  );
}

type StepRow = Extract<
  TimelineRow,
  { kind: "work" | "work-live" | "work-toggle" | "thinking" | "working" }
>;

export const isStepRow = (row: TimelineRow): row is StepRow =>
  row.kind === "work" ||
  row.kind === "work-live" ||
  row.kind === "work-toggle" ||
  row.kind === "thinking" ||
  row.kind === "working";

export function DocsStepRowCard({ row }: { readonly row: StepRow }) {
  const ctx = use(TimelineRowCtx);
  const open = useDocsStore((state) => state.openLogs.has(row.id));
  const toggleLog = useDocsStore((state) => state.toggleLog);
  const running = ctx.pendingApprovals.size === 0 ? "live" : "held";
  switch (row.kind) {
    case "working":
      return (
        <DocsStepCard
          entries={[]}
          phase="live"
          label="Tidying up the conversation"
          expanded={false}
          onToggle={null}
        />
      );
    case "thinking": {
      const { groupId } = row;
      return (
        <DocsStepCard
          entries={row.docsEntries ?? []}
          phase={running}
          label={row.label ?? "Thinking"}
          expanded={row.expanded === true}
          onToggle={groupId === undefined ? null : () => ctx.onToggleWorkGroup(groupId, row.id)}
        />
      );
    }
    case "work-toggle":
      return (
        <DocsStepCard
          entries={row.docsEntries ?? []}
          label={row.summary}
          expanded={row.expanded}
          onToggle={() => ctx.onToggleWorkGroup(row.groupId, row.id)}
        />
      );
    case "work-live":
      return (
        <DocsStepCard
          entries={row.groupedEntries}
          phase={row.active || running === "held" ? running : "ended"}
          label={row.entry.itemType === "reasoning" ? "Thinking" : row.entry.label}
          expanded={row.expanded}
          onToggle={() => ctx.onToggleWorkGroup(row.groupId, row.id)}
        />
      );
    case "work":
      return (
        <DocsStepCard
          entries={row.groupedEntries}
          label={row.displayLabel ?? row.groupedEntries[0]?.label ?? "Thought it over"}
          expanded={open}
          onToggle={() => toggleLog(row.id)}
        />
      );
  }
}
