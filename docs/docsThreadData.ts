import type { ThreadRunSummary } from "@t3tools/client-runtime/state/models";

import type { DocsAgentState } from "./docsStore";

export function docsAgentState(input: {
  readonly approval: boolean;
  readonly input: boolean;
  readonly working: boolean;
  readonly failed: boolean;
  readonly runStatus: ThreadRunSummary["status"] | null;
}): DocsAgentState {
  if (input.approval) return "approval";
  if (input.input) return "input";
  if (input.working) return "running";
  if (input.failed || input.runStatus === "failed") return "failed";
  return input.runStatus === "completed" ? "done" : "idle";
}
