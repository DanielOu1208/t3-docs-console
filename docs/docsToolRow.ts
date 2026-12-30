import { DOCS_CONSOLE } from "./console";

/** T3 Code writes tool rows as a sentence ("Read package.json"); a comment names the verb itself. */
const VERBS: Record<string, string> = {
  reading: "Read",
  read: "Read",
  viewed: "Read",
  viewing: "Read",
  editing: "Edit",
  edited: "Edit",
  updating: "Edit",
  updated: "Edit",
  creating: "New",
  created: "New",
  wrote: "New",
  writing: "New",
  deleting: "Del",
  deleted: "Del",
  running: "Run",
  ran: "Run",
  searching: "Find",
  searched: "Find",
  finding: "Find",
  found: "Find",
  listing: "List",
  listed: "List",
  fetching: "Get",
  fetched: "Get",
  opening: "Open",
  opened: "Open",
  tasks: "Tasks",
  using: "Use",
  used: "Use",
  called: "Call",
  calling: "Call",
};

const TEST_COMMAND =
  /(^|\s)(vitest|jest|pytest|(vp|npm|pnpm|yarn|bun|cargo|go|swift|deno|make)( run)? test)\b/;

export const isTestCommand = (command: string) => TEST_COMMAND.test(command);

export function splitToolLabel(label: string): { verb: string; rest: string } | null {
  if (!DOCS_CONSOLE) return null;
  const space = label.indexOf(" ");
  if (space <= 0) return null;
  const verb = VERBS[label.slice(0, space).toLowerCase()];
  if (verb === undefined) return null;
  const rest = label.slice(space + 1);
  return { verb: verb === "Run" && isTestCommand(rest) ? "Test" : verb, rest };
}

export type DocsToolState = "running" | "failed" | "done";

export function toolStateLabel(
  state: Exclude<DocsToolState, "running">,
  output: string | undefined,
): string {
  const count = (pattern: RegExp) => output?.match(pattern)?.[1];
  if (state === "failed") {
    const failed = count(/\b(\d+) fail(?:ed|ures?)\b/);
    return failed === undefined ? "Failed" : `${failed} fail`;
  }
  const passed = count(/\bTests\s+(\d+) passed\b/) ?? count(/\b(\d+) pass(?:ed)?\b/);
  return passed === undefined ? "Done" : `${passed} pass`;
}
