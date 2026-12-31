import { SharedTooltipTrigger } from "../components/ui/shared-tooltip";
import { useNowSecond } from "../hooks/useNowSecond";
import { DocsIcon } from "./DocsIcon";
import { DocsSyncing } from "./DocsSpinner";
import type { DocsStage } from "./docsStore";
import { shortTime } from "./docsTime";

function Saving({ since }: { readonly since: string }) {
  const seconds = Math.max(0, Math.floor((useNowSecond() - Date.parse(since)) / 1000));
  return (
    <>
      Saving… <time>{shortTime(seconds)}</time>
    </>
  );
}

/** Where the document says whether it is saved, this says what the agent is doing. */
export function DocsStatus({ stage }: { readonly stage: DocsStage }) {
  switch (stage.agent) {
    case "running":
      return (
        <span className="docs-status">
          <DocsSyncing />
          {stage.workStartedAt === null ? "Saving…" : <Saving since={stage.workStartedAt} />}
        </span>
      );
    case "approval":
      return (
        <span className="docs-status" data-tone="ask">
          <DocsIcon name="rate_review" />
          {stage.requests > 1 ? `${stage.requests} suggestions` : "1 suggestion"}
        </span>
      );
    case "input":
      return (
        <span className="docs-status" data-tone="ask">
          <DocsIcon name="comment" />1 question for you
        </span>
      );
    case "failed":
      return (
        <span className="docs-status" data-tone="bad">
          <DocsIcon name="error" />
          The last turn failed
        </span>
      );
    default:
      return (
        <SharedTooltipTrigger
          side="bottom"
          label="All changes saved (no turn is running)"
          render={<span className="docs-status" />}
        >
          <DocsIcon name="cloud_done" />
        </SharedTooltipTrigger>
      );
  }
}
