import type { ThreadStructureVisibleTurnItem } from "@t3tools/client-runtime/state/models";
import { commandDisplayText } from "@t3tools/client-runtime/work-log/command-label";
import type { RunId, ThreadId, TurnItemId } from "@t3tools/contracts/baseSchemas";
import * as DateTime from "effect/DateTime";

export type DocsItem = ThreadStructureVisibleTurnItem["item"];
export type DocsStepState = "done" | "running" | "failed" | "stopped";

const TOOL_NAMES: ReadonlyArray<readonly [RegExp, string]> = [
  [/fetch|web|browser|preview/i, "WEB"],
  [/edit|write|create|patch|replace/i, "EDIT"],
  [/grep|glob|search|find|list|^ls$/i, "FIND"],
  [/read|view/i, "READ"],
  [/exec|bash|shell|command/i, "RUN"],
  [/todo|plan/i, "PLAN"],
];

export function toolVerb(item: DocsItem): string | null {
  switch (item.type) {
    case "command_execution":
      return "RUN";
    case "file_change":
      return "EDIT";
    case "file_search":
      return "FIND";
    case "web_search":
      return "WEB";
    case "todo_list":
      return "PLAN";
    case "subagent":
      return "AGENT";
    case "dynamic_tool": {
      const name = item.toolName ?? item.title ?? "";
      return TOOL_NAMES.find(([pattern]) => pattern.test(name))?.[1] ?? "TOOL";
    }
    default:
      return null;
  }
}

const AGENT_TERMINAL = "acp-agent-terminal:";
const TWIN_WINDOW_MS = 5000;
const startOf = (item: DocsItem) =>
  item.startedAt === null ? 0 : DateTime.toEpochMillis(item.startedAt);

const withoutTwins = new WeakMap<
  ReadonlyArray<{ readonly item: DocsItem }>,
  ReadonlyArray<unknown>
>();

/**
 * Droid opens a terminal for each command next to the tool call that reports its result. T3 Code
 * lists both, and the terminal's row never learns that the command ended, so it is left out here.
 */
export function withoutTerminalTwins<Row extends { readonly item: DocsItem }>(
  rows: ReadonlyArray<Row>,
): ReadonlyArray<Row> {
  const known = withoutTwins.get(rows);
  if (known !== undefined) return known as ReadonlyArray<Row>;
  const isTerminal = (item: DocsItem) =>
    item.type === "command_execution" &&
    item.nativeItemRef?.nativeId?.startsWith(AGENT_TERMINAL) === true;
  let result = rows;
  if (rows.some(({ item }) => isTerminal(item))) {
    const reported = new Map<string, number[]>();
    for (const { item } of rows) {
      if (item.type !== "command_execution" || isTerminal(item)) continue;
      const starts = reported.get(item.input);
      if (starts) starts.push(startOf(item));
      else reported.set(item.input, [startOf(item)]);
    }
    result = rows.filter(
      ({ item }) =>
        item.type !== "command_execution" ||
        !isTerminal(item) ||
        !reported
          .get(item.input)
          ?.some((start) => Math.abs(start - startOf(item)) < TWIN_WINDOW_MS),
    );
  }
  withoutTwins.set(rows, result);
  return result;
}

/** A command on one line, without the `cd` most agents put in front of it. */
export function shortCommand(command: string): string {
  const full = commandDisplayText(command).trim();
  const rest = full.replace(/^cd (?:"[^"]*"|'[^']*'|[^\s;&|]+)[ \t]*(?:&&|;|\n)\s*/u, "") || full;
  return rest.replace(/\s+/gu, " ").trim();
}

const shortPath = (path: string) => path.split("/").slice(-2).join("/");

const PATH_KEYS = ["file_path", "filePath", "path", "directory_path", "notebook_path"];
const TEXT_KEYS = ["pattern", "patterns", "query", "url", "command", "description", "prompt"];

function toolTarget(input: unknown): string | null {
  if (input === null || typeof input !== "object") return null;
  const fields = input as Readonly<Record<string, unknown>>;
  const text = (key: string) => {
    const value = fields[key];
    const first: unknown = Array.isArray(value) ? value[0] : value;
    return typeof first === "string" && first.trim() !== "" ? first : null;
  };
  for (const key of TEXT_KEYS) {
    const value = text(key);
    if (value !== null) return key === "command" ? shortCommand(value) : value;
  }
  for (const key of PATH_KEYS) {
    const value = text(key);
    if (value !== null) return shortPath(value);
  }
  return null;
}

/** What a step works on: the command, the file, the search text or the agent's job. */
export function stepTarget(item: DocsItem): string {
  const target = (() => {
    switch (item.type) {
      case "command_execution":
        return item.description?.trim() || shortCommand(item.input);
      case "file_change":
        return shortPath(item.fileName);
      case "file_search":
        return item.pattern ?? null;
      case "web_search":
        return item.patterns?.[0] ?? null;
      case "todo_list":
        return "to-do list";
      case "subagent":
        return item.title ?? item.prompt;
      case "dynamic_tool":
        return toolTarget(item.input) ?? item.toolName;
      default:
        return null;
    }
  })();
  return (target ?? item.title ?? "").replace(/\s+/gu, " ").trim().slice(0, 400);
}

export interface DocsStep {
  readonly id: TurnItemId;
  readonly threadId: ThreadId;
  readonly type: DocsItem["type"];
  readonly verb: string;
  readonly target: string;
  readonly state: DocsStepState;
  readonly startedAt: number | null;
  readonly completedAt: number | null;
  readonly additions: number | null;
  readonly deletions: number | null;
}

export function toDocsStep(item: DocsItem): DocsStep | null {
  const verb = toolVerb(item);
  if (verb === null) return null;
  const change = item.type === "file_change" ? item : null;
  return {
    id: item.id,
    threadId: item.threadId,
    type: item.type,
    verb,
    target: stepTarget(item),
    state:
      item.status === "running" || item.status === "pending"
        ? "running"
        : item.status === "failed"
          ? "failed"
          : item.status === "cancelled" || item.status === "interrupted"
            ? "stopped"
            : "done",
    startedAt: item.startedAt === null ? null : DateTime.toEpochMillis(item.startedAt),
    completedAt: item.completedAt === null ? null : DateTime.toEpochMillis(item.completedAt),
    additions: change?.additions ?? null,
    deletions: change?.deletions ?? null,
  };
}

export function stepsOfRun(
  rows: ReadonlyArray<ThreadStructureVisibleTurnItem>,
  runId: RunId | null,
): ReadonlyArray<DocsStep> {
  if (runId === null) return [];
  return withoutTerminalTwins(rows).flatMap(({ item }) => {
    const step = item.runId === runId ? toDocsStep(item) : null;
    return step === null ? [] : [step];
  });
}
