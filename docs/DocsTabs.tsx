import { scopeThreadRef, scopedThreadKey } from "@t3tools/client-runtime/environment";
import type { EnvironmentThreadShell } from "@t3tools/client-runtime/state/shell";
import {
  hasUnseenCompletion,
  resolveThreadListRowStatus,
} from "@t3tools/client-runtime/state/thread-status";
import { useNavigate } from "@tanstack/react-router";

import { SharedTooltipTrigger } from "../components/ui/shared-tooltip";
import { useQuietThreadShells } from "../state/entities";
import { buildThreadRouteParams } from "../threadRoutes";
import { useUiStateStore } from "../uiStateStore";
import { DocsIcon } from "./DocsIcon";
import { useDocsStore, type DocsStage } from "./docsStore";
import { DocsSpinner } from "./DocsSpinner";

const MAX_TABS = 8;

type TabState = "asks" | "working" | "news" | "quiet";
const RANK: Record<TabState, number> = { asks: 0, working: 1, news: 2, quiet: 3 };

export function DocsSheet() {
  return <span aria-hidden className="docs-sheet" />;
}

function Tab({
  active,
  state,
  title,
  onOpen,
  onClose,
}: {
  readonly active: boolean;
  readonly state: TabState;
  readonly title: string;
  readonly onOpen: () => void;
  readonly onClose: (() => void) | null;
}) {
  return (
    <div className="docs-tab" data-active={active ? "" : undefined} data-state={state}>
      <SharedTooltipTrigger
        side="bottom"
        label={title}
        render={
          <button
            type="button"
            role="tab"
            aria-selected={active}
            onClick={onOpen}
            onAuxClick={(event) => {
              if (event.button === 1) onClose?.();
            }}
          />
        }
      >
        {state === "working" ? <DocsSpinner /> : <DocsSheet />}
        <span dir="auto">
          {state === "asks" ? "(1) " : ""}
          {title}
        </span>
      </SharedTooltipTrigger>
      {onClose === null ? null : (
        <button type="button" aria-label={`Close the tab ${title}`} onClick={onClose}>
          <DocsIcon name="close" />
        </button>
      )}
    </div>
  );
}

function tabState(thread: EnvironmentThreadShell, lastVisitedAt: string | undefined): TabState {
  const status = resolveThreadListRowStatus({
    ...thread,
    lastVisitedAt: lastVisitedAt ?? thread.lastVisitedAt,
  });
  if (status === "approval" || status === "input" || status === "action" || status === "request") {
    return "asks";
  }
  if (status === "working" || status === "preparing") return "working";
  return hasUnseenCompletion({ ...thread, lastVisitedAt: lastVisitedAt ?? thread.lastVisitedAt })
    ? "news"
    : "quiet";
}

/** Threads as browser tabs: the open one, the ones that wait or work, then the latest. */
export function DocsTabs({
  stage,
  onNew,
}: {
  readonly stage: DocsStage | null;
  readonly onNew: () => void;
}) {
  const navigate = useNavigate();
  const visited = useUiStateStore((state) => state.threadLastVisitedAtById);
  const closed = useDocsStore((state) => state.closedTabs);
  const closeTab = useDocsStore((state) => state.closeTab);
  const openKey = stage?.threadRef == null ? null : scopedThreadKey(stage.threadRef);
  const tabs = useQuietThreadShells(true)
    .filter((thread) => thread.archivedAt === null)
    .map((thread) => {
      const ref = scopeThreadRef(thread.environmentId, thread.id);
      const key = scopedThreadKey(ref);
      return { thread, ref, key, state: tabState(thread, visited[key]) };
    })
    .filter(
      ({ thread, key, state }) =>
        key === openKey ||
        state === "asks" ||
        state === "working" ||
        // A closed tab comes back when its thread moves on.
        (thread.settledOverride !== "settled" && closed.get(key) !== thread.updatedAt),
    )
    .toSorted(
      (a, b) =>
        Number(b.key === openKey) - Number(a.key === openKey) ||
        RANK[a.state] - RANK[b.state] ||
        b.thread.updatedAt.localeCompare(a.thread.updatedAt),
    )
    .slice(0, MAX_TABS);
  const go = (ref: (typeof tabs)[number]["ref"]) =>
    void navigate({ to: "/$environmentId/$threadId", params: buildThreadRouteParams(ref) });
  return (
    <div className="docs-strip">
      <div role="tablist" aria-label="Open threads" className="docs-tabs">
        {openKey === null ? (
          <Tab
            active
            state="quiet"
            title={stage?.title ?? "T3 Docs"}
            onOpen={() => undefined}
            onClose={null}
          />
        ) : null}
        {tabs.map(({ thread, ref, key, state }) => (
          <Tab
            key={key}
            active={key === openKey}
            state={key === openKey && state === "news" ? "quiet" : state}
            title={thread.title}
            onOpen={() => go(ref)}
            onClose={
              state === "asks" || state === "working"
                ? null
                : () => {
                    closeTab(key, thread.updatedAt);
                    const next = tabs.find((tab) => tab.key !== key);
                    if (key === openKey && next !== undefined) go(next.ref);
                  }
            }
          />
        ))}
      </div>
      <button type="button" className="docs-new-tab" aria-label="New thread" onClick={onNew}>
        <DocsIcon name="add" />
      </button>
    </div>
  );
}
