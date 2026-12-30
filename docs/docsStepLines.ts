import type { WorkLogEntry } from "../session-logic";
import { DOCS_CONSOLE } from "./console";
import { shortCommand, toDocsStep, type DocsStep, type DocsStepState } from "./docsSteps";
import { isTestCommand, splitToolLabel, toolStateLabel } from "./docsToolRow";

/** All the steps of one kind that ended, or all of them that were stopped. */
export interface DocsLine {
  readonly verb: string;
  /** What the steps worked on, each once. */
  readonly targets: ReadonlyArray<string>;
  readonly seconds: number;
  /** Lines changed or tests passed. */
  readonly note: string | null;
  readonly failure: string | null;
  readonly allFailed: boolean;
  readonly stopped: boolean;
}

export interface DocsStepSummary {
  readonly lines: ReadonlyArray<DocsLine>;
  readonly open: {
    readonly id: string;
    readonly verb: string;
    readonly target: string;
    readonly startedAt: string;
    /** Other steps that run at the same time. */
    readonly others: number;
  } | null;
}

interface Piece {
  readonly id: string;
  readonly verb: string;
  readonly target: string;
  readonly state: DocsStepState;
  readonly startedAt: string;
  readonly step: DocsStep | null;
  readonly output: string | undefined;
}

const NOT_STEPS = new Set<WorkLogEntry["itemType"]>([
  "reasoning",
  "approval_request",
  "user_input_request",
]);

const fileName = (path: string) => path.split("/").at(-1) || path;

function pieceOf(entry: WorkLogEntry): Piece | null {
  if (NOT_STEPS.has(entry.itemType)) return null;
  const base = { id: entry.id, startedAt: entry.createdAt };
  const item = entry.projectedItem?.item;
  const step = item === undefined ? null : toDocsStep(item);
  if (item !== undefined && step !== null) {
    const command = item.type === "command_execution" ? shortCommand(item.input) : null;
    const target = command ?? step.target;
    return {
      ...base,
      step,
      state: step.state,
      verb: step.verb === "RUN" && isTestCommand(command ?? target) ? "TEST" : step.verb,
      target: step.verb === "READ" || step.verb === "EDIT" ? fileName(target) : target,
      output: item.type === "command_execution" ? item.output : undefined,
    };
  }
  const label = splitToolLabel(entry.label);
  return {
    ...base,
    step: null,
    state:
      entry.toolLifecycleStatus === "inProgress"
        ? "running"
        : entry.toolLifecycleStatus === "failed"
          ? "failed"
          : "done",
    verb: label?.verb.toUpperCase() ?? "TOOL",
    target: label?.rest ?? entry.toolTitle ?? entry.label,
    output: undefined,
  };
}

function lineOf(pieces: ReadonlyArray<Piece>, verb: string): DocsLine {
  const failed = pieces.filter((piece) => piece.state === "failed");
  const changed = pieces.flatMap(({ step }) =>
    step === null || (step.additions === null && step.deletions === null) ? [] : [step],
  );
  const sum = (key: "additions" | "deletions") =>
    changed.reduce((total, step) => total + (step[key] ?? 0), 0);
  const last = pieces.at(-1);
  const passed =
    verb === "TEST" && last?.state === "done" ? toolStateLabel("done", last.output) : "Done";
  return {
    verb,
    targets: [...new Set(pieces.flatMap(({ target }) => (target === "" ? [] : [target])))],
    seconds: Math.round(
      pieces.reduce((total, { step }) => {
        if (step === null || step.startedAt === null || step.completedAt === null) return total;
        return total + Math.max(0, step.completedAt - step.startedAt);
      }, 0) / 1000,
    ),
    note:
      changed.length > 0
        ? `+${sum("additions")} −${sum("deletions")}`
        : passed !== "Done"
          ? passed
          : null,
    failure:
      failed.length === 0
        ? null
        : pieces.length === 1
          ? toolStateLabel("failed", failed[0]?.output)
          : `${failed.length} failed`,
    allFailed: failed.length === pieces.length,
    stopped: last?.state === "stopped",
  };
}

/** Whether a comment can name these steps; a group of thoughts has none. */
export const hasDocsSteps = (
  entries: ReadonlyArray<WorkLogEntry> | undefined,
): entries is ReadonlyArray<WorkLogEntry> =>
  entries !== undefined && entries.some((entry) => !NOT_STEPS.has(entry.itemType));

/** `held` is a turn that waits for the user, so its open step has not happened yet. */
export type DocsPhase = "ended" | "live" | "held";

/** One line for each kind of finished step, and the latest step that is still open. */
export function summarizeDocsSteps(
  entries: ReadonlyArray<WorkLogEntry>,
  phase: DocsPhase,
): DocsStepSummary {
  const pieces = entries.flatMap((entry) => pieceOf(entry) ?? []);
  const open = phase === "ended" ? [] : pieces.filter((piece) => piece.state === "running");
  const kinds = new Map<string, Piece[]>();
  for (const piece of pieces) {
    if (open.includes(piece)) continue;
    const key = piece.state === "stopped" ? `${piece.verb} stopped` : piece.verb;
    const kind = kinds.get(key);
    if (kind) kind.push(piece);
    else kinds.set(key, [piece]);
  }
  const latest = open.at(-1);
  return {
    lines: Array.from(kinds.values(), (kind) => lineOf(kind, kind[0]!.verb)),
    open:
      latest === undefined
        ? null
        : {
            id: latest.id,
            verb: latest.verb,
            target: latest.target,
            startedAt: latest.startedAt,
            others: open.length - 1,
          },
  };
}

/** Hands a folded timeline row the steps behind it. The stock timeline has no use for them. */
export const docsFoldedSteps = (entries: ReadonlyArray<WorkLogEntry>) =>
  DOCS_CONSOLE ? { docsEntries: entries } : {};
