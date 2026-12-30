import {
  isAtomCommandInterrupted,
  squashAtomCommandFailure,
  type AtomCommandResult,
} from "@t3tools/client-runtime/state/runtime";
import { thrownErrorMessage } from "@t3tools/client-runtime/errors";
import { AuthOrchestrationOperateScope } from "@t3tools/contracts/auth";
import { useRef, useState } from "react";

import { useMessages } from "gt-react";
import { toastManager } from "../components/ui/toast";
import { SharedTooltipTrigger } from "../components/ui/shared-tooltip";
import { useNewThreadHandler } from "../hooks/useHandleNewThread";
import { useThreadActions } from "../hooks/useThreadActions";
import { useOrchestrationCommand } from "../state/use-orchestration-command";
import { useQuietThreadShell } from "../state/entities";
import { useEnvironmentScope } from "../state/session";
import { threadEnvironment } from "../state/threads";
import { openDocsSearch } from "./docsActions";
import { DocsIcon } from "./DocsIcon";
import { useDocsStore, type DocsStage } from "./docsStore";

export interface DocsThreadActions {
  readonly pinned: boolean;
  readonly settled: boolean;
  readonly renaming: boolean;
  readonly create: () => void;
  readonly rename: () => void;
  readonly commitTitle: (title: string | null) => void;
  readonly pin: () => void;
  readonly settle: () => void;
}

export function useDocsThreadActions(stage: DocsStage | null): DocsThreadActions {
  const threadRef = stage?.threadRef ?? null;
  const [renaming, setRenaming] = useState<string | null>(null);
  const shell = useQuietThreadShell(threadRef);
  const update = useOrchestrationCommand(threadEnvironment.updateMetadata, {
    reportFailure: false,
  });
  const { pinThread, unpinThread, settleThread, unsettleThread } = useThreadActions();
  const newThread = useNewThreadHandler();
  const allowed = useEnvironmentScope(
    threadRef?.environmentId ?? null,
    AuthOrchestrationOperateScope,
  );
  const m = useMessages();
  const report = (title: string) => (result: AtomCommandResult<unknown, unknown>) => {
    if (result._tag !== "Failure" || isAtomCommandInterrupted(result)) return;
    const description = thrownErrorMessage(squashAtomCommandFailure(result), m);
    toastManager.add({ type: "error", title, description: description ?? "An error occurred." });
  };
  const pinned = shell?.pinnedAt != null;
  const settled = shell?.settledOverride === "settled";
  return {
    pinned,
    settled,
    renaming: renaming !== null && renaming === threadRef?.threadId,
    create: () => {
      if (stage?.projectRef == null) openDocsSearch();
      else void newThread(stage.projectRef);
    },
    rename: () => {
      if (threadRef !== null && allowed) setRenaming(threadRef.threadId);
    },
    commitTitle: (title) => {
      setRenaming(null);
      const next = title?.trim() ?? "";
      if (threadRef === null || next === "" || next === stage?.title) return;
      void update({
        environmentId: threadRef.environmentId,
        input: { threadId: threadRef.threadId, title: next },
      }).then(report("Failed to rename the thread"));
    },
    pin: () => {
      if (threadRef !== null && allowed) {
        void (pinned ? unpinThread : pinThread)(threadRef).then(
          report("Failed to change the star"),
        );
      }
    },
    settle: () => {
      if (threadRef !== null && allowed) {
        void (settled ? unsettleThread : settleThread)(threadRef).then(
          report("Failed to move the thread"),
        );
      }
    },
  };
}

export function DocsTitle({
  stage,
  actions,
}: {
  readonly stage: DocsStage;
  readonly actions: DocsThreadActions;
}) {
  const abandoned = useRef(false);
  const saved = stage.threadRef !== null;
  if (actions.renaming) {
    return (
      <input
        autoFocus
        dir="auto"
        aria-label="Document name"
        className="docs-title"
        defaultValue={stage.title}
        size={Math.min(60, Math.max(12, stage.title.length))}
        onFocus={(event) => {
          abandoned.current = false;
          event.currentTarget.select();
        }}
        onBlur={(event) =>
          actions.commitTitle(abandoned.current ? null : event.currentTarget.value)
        }
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === "Escape") abandoned.current = true;
          if (event.key !== "Enter" && event.key !== "Escape") return;
          // Leaving the field moves the focus to the message box, where Enter would send it.
          event.preventDefault();
          event.stopPropagation();
          event.currentTarget.blur();
        }}
      />
    );
  }
  return (
    <>
      <SharedTooltipTrigger
        side="bottom"
        label={saved ? `Rename “${stage.title}”` : "Untitled document"}
        render={
          <button
            type="button"
            dir="auto"
            className="docs-title"
            disabled={!saved}
            onClick={actions.rename}
          />
        }
      >
        {stage.title}
      </SharedTooltipTrigger>
      {saved ? (
        <>
          <SharedTooltipTrigger
            side="bottom"
            label={actions.pinned ? "Remove star (unpin)" : "Star (pin)"}
            render={
              <button
                type="button"
                className="docs-icon-button"
                aria-pressed={actions.pinned}
                aria-label="Star"
                onClick={actions.pin}
              />
            }
          >
            <DocsIcon name="star" />
          </SharedTooltipTrigger>
          <SharedTooltipTrigger
            side="bottom"
            label={actions.settled ? "Move out of Settled" : "Move to Settled"}
            render={
              <button
                type="button"
                className="docs-icon-button"
                aria-pressed={actions.settled}
                aria-label="Move to Settled"
                onClick={actions.settle}
              />
            }
          >
            <DocsIcon name="drive_file_move" />
          </SharedTooltipTrigger>
        </>
      ) : null}
    </>
  );
}

/** Closes the harmless document again, or opens it. */
export function DocsLogo() {
  const toggleDecoy = useDocsStore((state) => state.toggleDecoy);
  return (
    <SharedTooltipTrigger
      side="bottom"
      label="Look busy (⌘.)"
      render={
        <button type="button" className="docs-logo" aria-label="Look busy" onClick={toggleDecoy} />
      }
    >
      <span aria-hidden>T3</span>
    </SharedTooltipTrigger>
  );
}
