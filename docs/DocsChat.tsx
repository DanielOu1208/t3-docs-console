import type { ContextWindowSnapshot } from "@t3tools/client-runtime/state/context-window";
import { useEffect, type RefObject } from "react";

import ThreadGitActionsControl from "../components/GitActionsControl";
import { ThreadDetailsContext, ThreadDetailsUsage } from "../components/chat/ThreadDetailsUsage";
import { Popover, PopoverPopup, PopoverTrigger } from "../components/ui/popover";
import { SharedTooltipTrigger } from "../components/ui/shared-tooltip";
import { observeResize } from "../lib/observeResize";
import { useRightPanelStore } from "../rightPanelStore";
import { useDescendantSubagentShells } from "../state/entities";
import { ANIMAL_NAME, helperAnimal, MAIN_ANIMAL } from "./agents";
import { DocsAvatar } from "./DocsAvatar";
import { refloatDocs } from "./docsFloat";
import { DocsIcon } from "./DocsIcon";
import { DocsSlot } from "./DocsSlot";
import { useDocsComments, useDocsStore, type DocsStage } from "./docsStore";

const PAGE = 816;
const COMMENTS = 318;
const GAP = 16;
const EDGE = 22;
const MIN_SIDE_PAGE = 580;

/** Fits the page and the comments to the chat column. Set on the element, so no row draws again. */
function layoutDocs(element: HTMLElement, comments: boolean): void {
  const width = element.clientWidth;
  const side = comments && width >= EDGE * 2 + MIN_SIDE_PAGE + GAP + COMMENTS;
  const extra = side ? GAP + COMMENTS : 0;
  const page = Math.min(PAGE, width - EDGE * 2 - extra);
  const left = Math.max(EDGE, Math.floor((width - page - extra) / 2));
  element.dataset.docsComments = side ? "side" : comments ? "inline" : "off";
  element.style.setProperty("--docs-page", `${page}px`);
  element.style.setProperty("--docs-left", `${left}px`);
  element.style.setProperty(
    "--docs-pad",
    `${Math.round(Math.min(96, Math.max(20, page * 0.118)))}px`,
  );
  refloatDocs(element);
}

function Share(props: Parameters<typeof ThreadGitActionsControl>[0]) {
  return (
    <Popover>
      <PopoverTrigger
        render={<button type="button" className="docs-share" aria-label="Share your changes" />}
      >
        <DocsIcon name="lock" />
        Share
        <DocsIcon name="arrow_drop_down" />
      </PopoverTrigger>
      <PopoverPopup align="end">
        <div className="docs-popup">
          <b>Share your changes</b>
          <ThreadGitActionsControl {...props} />
        </div>
      </PopoverPopup>
    </Popover>
  );
}

function People({ stage }: { readonly stage: DocsStage }) {
  const { threadRef } = stage;
  const helpers = useDescendantSubagentShells(threadRef)
    .filter((shell) => shell.activeRunId != null)
    .slice(0, 3);
  const busy = stage.agent === "running" || stage.agent === "approval" || stage.agent === "input";
  const show = () => {
    if (threadRef !== null) useRightPanelStore.getState().open(threadRef, "subagents");
  };
  return (
    <>
      {helpers.map((helper) => (
        <SharedTooltipTrigger
          key={helper.id}
          side="bottom"
          label={`${ANIMAL_NAME[helperAnimal(helper.id)]}: ${helper.title}`}
          render={<button type="button" data-busy onClick={show} />}
        >
          <DocsAvatar animal={helperAnimal(helper.id)} />
        </SharedTooltipTrigger>
      ))}
      <SharedTooltipTrigger
        side="bottom"
        label={busy ? "Anonymous Capybara is in this document" : "Helpers"}
        render={
          <button
            type="button"
            data-busy={busy ? "" : undefined}
            disabled={threadRef === null}
            onClick={show}
          />
        }
      >
        <DocsAvatar animal={MAIN_ANIMAL} />
      </SharedTooltipTrigger>
    </>
  );
}

function WordCount({
  usage,
  ...limits
}: { readonly usage: ContextWindowSnapshot | null } & Parameters<typeof ThreadDetailsUsage>[0]) {
  return (
    <Popover>
      <PopoverTrigger
        render={<button type="button" className="docs-count" aria-label="Context used" />}
      >
        {usage === null ? "Word count" : `${usage.usedTokens.toLocaleString()} words`}
        <DocsIcon name="arrow_drop_down" />
      </PopoverTrigger>
      <PopoverPopup side="top" align="start">
        <div className="docs-popup">
          <b>Word count (context used, in tokens)</b>
          {usage === null ? (
            <p>The agent has not reported it for this thread yet.</p>
          ) : (
            <ThreadDetailsContext usage={usage} />
          )}
          <ThreadDetailsUsage {...limits} />
        </div>
      </PopoverPopup>
    </Popover>
  );
}

/** Connects the open chat to the document window around it. */
export function DocsChat({
  stage,
  columnRef,
  share,
  usage,
}: {
  readonly stage: DocsStage;
  readonly columnRef: RefObject<HTMLElement | null>;
  /** Null where there is no Git repository to share to. */
  readonly share: Parameters<typeof ThreadGitActionsControl>[0] | null;
  readonly usage: Parameters<typeof WordCount>[0];
}) {
  const publish = useDocsStore((state) => state.publish);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- hands the open thread's state to the window, which renders outside the chat
  useEffect(() => {
    publish(stage);
  });
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- clears the window when the chat closes
  useEffect(() => () => publish(null), [publish]);
  return (
    <>
      <DocsPageFit columnRef={columnRef} />
      <DocsSlot name="people">
        <People stage={stage} />
      </DocsSlot>
      <DocsSlot name="share">{share === null ? null : <Share {...share} />}</DocsSlot>
      <DocsSlot name="count">
        <WordCount {...usage} />
      </DocsSlot>
    </>
  );
}

/** Sizes the page to its column. Side chats use it on their own. */
export function DocsPageFit({ columnRef }: { readonly columnRef: RefObject<HTMLElement | null> }) {
  const comments = useDocsComments((state) => state.shown);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- measures the chat column, which the panels around it resize
  useEffect(() => {
    const element = columnRef.current;
    if (element === null) return;
    layoutDocs(element, comments);
    return observeResize(element, () => layoutDocs(element, comments));
  }, [columnRef, comments]);
  return null;
}
