import {
  FULL_ACCESS_OVERRIDE_QUESTION,
  fullAccessOverrideExplanation,
  PROJECT_APPROVAL_LABEL,
  PUSH_HOOKS_APPROVAL_QUESTION,
} from "@t3tools/client-runtime/state/thread-requests";
import { AuthSettingsWriteScope } from "@t3tools/contracts/auth";
import type {
  ProviderApprovalDecision,
  ProviderApprovalOption,
} from "@t3tools/contracts/providerPolicy";
import { workspaceRelativeFilePath } from "@t3tools/shared/path";
import { useMessages } from "gt-react";
import { use } from "react";

import { ApprovalText } from "../components/chat/ApprovalText";
import { PushHooksApprovalDetails } from "../components/chat/PushHooksApprovalDetails";
import { TimelineRowCtx } from "../components/chat/timelineRowContext";
import { Menu, MenuItem, MenuPopup, MenuTrigger } from "../components/ui/menu";
import { SharedTooltipTrigger } from "../components/ui/shared-tooltip";
import { useNowSecond } from "../hooks/useNowSecond";
import type { PendingApproval } from "../session-logic";
import { useEnvironmentScope } from "../state/session";
import { DocsIcon } from "./DocsIcon";
import { DocsCommentHead } from "./DocsStepCard";
import { focusDocsEditor } from "./docsStore";
import { shortTime } from "./docsTime";

const KIND: Record<PendingApproval["requestKind"], string> = {
  command: "Run",
  "file-change": "Edit",
  "file-read": "Read",
  permission: "Allow",
  "mcp-elicitation": "Allow",
};

const DEFAULT_OPTIONS: ReadonlyArray<ProviderApprovalOption> = [
  { decision: "accept", label: "Approve" },
  { decision: "decline", label: "Decline" },
  { decision: "acceptForSession", label: "Always approve in this session" },
  { decision: "cancel", label: "Decline and stop the turn" },
];

/** A file inside the project by its short path. Commands and files elsewhere stay exact. */
function askedFor({ detail, requestKind }: PendingApproval, workspaceRoot: string | undefined) {
  if (!detail) return KIND[requestKind];
  if (requestKind !== "file-change" && requestKind !== "file-read") return detail;
  return (workspaceRoot && workspaceRelativeFilePath(detail, workspaceRoot)) || detail;
}

function Waited({ since }: { readonly since: string }) {
  return shortTime(Math.max(0, Math.floor((useNowSecond() - Date.parse(since)) / 1000)));
}

/** What the agent asks for, as green suggested text where the agent stopped writing. */
export function DocsSuggestedText({ approval }: { readonly approval: PendingApproval }) {
  const m = useMessages();
  const { workspaceRoot } = use(TimelineRowCtx);
  return (
    <div className="docs-suggested" data-kind={approval.requestKind}>
      {approval.pushHooks ? (
        <>
          <p>{m(PUSH_HOOKS_APPROVAL_QUESTION)}</p>
          <PushHooksApprovalDetails pushHooks={approval.pushHooks} />
        </>
      ) : (
        <ApprovalText text={askedFor(approval, workspaceRoot)} label="What the agent asks for" />
      )}
      <span aria-hidden className="docs-cursor" />
    </div>
  );
}

/** The card that accepts or rejects the suggestion. */
export function DocsSuggestionCard({ approval }: { readonly approval: PendingApproval }) {
  const {
    respondingRequestIds,
    canOperateThread,
    onRespondToApproval,
    activeThreadEnvironmentId,
    workspaceRoot,
  } = use(TimelineRowCtx);
  const m = useMessages();
  const canRemember = useEnvironmentScope(activeThreadEnvironmentId, AuthSettingsWriteScope);
  const live = approval.responseCapability === "live";
  const disabled =
    !live ||
    !canOperateThread ||
    onRespondToApproval === undefined ||
    respondingRequestIds.includes(approval.requestId);
  const options = approval.options ?? DEFAULT_OPTIONS;
  const more = options.filter(
    ({ decision, scope }) =>
      decision !== "accept" && decision !== "decline" && (scope !== "project" || canRemember),
  );
  const respond = (decision: ProviderApprovalDecision) =>
    void onRespondToApproval?.(approval.requestId, decision);
  const answer = (decision: "accept" | "decline", icon: "check" | "close") => {
    const option = options.find((candidate) => candidate.decision === decision);
    return option === undefined ? null : (
      <SharedTooltipTrigger
        label={option.warning ?? option.label}
        render={
          <button
            type="button"
            data-answer={decision}
            disabled={disabled}
            aria-label={option.label}
            aria-description={option.warning}
            onClick={() => respond(decision)}
          />
        }
      >
        <DocsIcon name={icon} />
      </SharedTooltipTrigger>
    );
  };
  return (
    <div role="group" aria-label="Suggestion waiting for you" className="docs-card" data-live>
      <DocsCommentHead
        when={
          <>
            Waiting for you · <Waited since={approval.createdAt} />
          </>
        }
      >
        <div className="docs-answers">
          {answer("accept", "check")}
          {answer("decline", "close")}
          {more.length === 0 ? null : (
            <Menu>
              <MenuTrigger
                disabled={disabled}
                render={<button type="button" aria-label="More answers" />}
              >
                <DocsIcon name="more_vert" />
              </MenuTrigger>
              <MenuPopup align="end" width="content">
                {more.map((option) => (
                  <MenuItem
                    key={option.decision}
                    aria-description={option.warning}
                    onClick={() => respond(option.decision)}
                  >
                    {option.scope === "project" ? m(PROJECT_APPROVAL_LABEL) : option.label}
                  </MenuItem>
                ))}
              </MenuPopup>
            </Menu>
          )}
        </div>
      </DocsCommentHead>
      <p className="docs-ask">
        {KIND[approval.requestKind]}
        {approval.appName ? ` (${approval.appName})` : ""}: “
        <code>{askedFor(approval, workspaceRoot)}</code>”
      </p>
      {approval.reason ? <p className="docs-reason">{approval.reason}</p> : null}
      {approval.fullAccessOverride ? (
        <p className="docs-reason">
          <b>{m(FULL_ACCESS_OVERRIDE_QUESTION)}</b>{" "}
          {fullAccessOverrideExplanation(approval.fullAccessOverride, m)}
        </p>
      ) : null}
      {live ? (
        <button type="button" className="docs-field" onClick={focusDocsEditor}>
          Reply or add others with @
        </button>
      ) : (
        <p className="docs-reason">
          The agent’s process is gone. Stop or restart the turn to continue.
        </p>
      )}
    </div>
  );
}
