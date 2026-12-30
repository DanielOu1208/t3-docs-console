import { useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import { SharedTooltipTrigger } from "../components/ui/shared-tooltip";
import { selectActiveRightPanelSurface, useRightPanelStore } from "../rightPanelStore";
import { DOCS_OPERATOR } from "./console";
import { openDocsSearch, toggleDocsPanel, type DocsPanel } from "./docsActions";
import { DocsDecoy } from "./DocsDecoy";
import { DocsIcon } from "./DocsIcon";
import { DocsMenus } from "./DocsMenus";
import { DocsSlotTarget } from "./DocsSlot";
import { DocsStatus } from "./DocsStatus";
import { useDocsComments, useDocsStore, type DocsStage } from "./docsStore";
import { DocsTabs } from "./DocsTabs";
import { DocsLogo, DocsTitle, useDocsThreadActions } from "./DocsTitle";
import { DocsToolbar } from "./DocsToolbar";
import type { IconName } from "./icons";

function IconButton({
  icon,
  label,
  active,
  disabled = false,
  side = "bottom",
  className = "docs-icon-button",
  onClick,
}: {
  readonly icon: IconName;
  readonly label: string;
  readonly active?: boolean | undefined;
  readonly disabled?: boolean;
  readonly side?: "bottom" | "left";
  readonly className?: string;
  readonly onClick: () => void;
}) {
  return (
    <SharedTooltipTrigger
      side={side}
      label={label}
      render={
        <button
          type="button"
          className={className}
          data-icon={icon}
          aria-label={label}
          aria-pressed={active}
          disabled={disabled}
          onClick={onClick}
        />
      }
    >
      <DocsIcon name={icon} />
    </SharedTooltipTrigger>
  );
}

export function DocsAddress({ children }: { readonly children: ReactNode }) {
  const router = useRouter();
  const navigate = useNavigate();
  return (
    <div className="docs-address">
      <IconButton icon="arrow_back" label="Back" onClick={() => router.history.back()} />
      <IconButton icon="arrow_forward" label="Forward" onClick={() => router.history.forward()} />
      <IconButton icon="refresh" label="Reload" onClick={() => window.location.reload()} />
      <button type="button" className="docs-omnibox" onClick={openDocsSearch}>
        <DocsIcon name="tune" />
        <span>
          <b>docs.t3.code</b>
          {children}
        </span>
      </button>
      <IconButton
        icon="extension"
        label="Extensions (coding agents)"
        onClick={() => void navigate({ to: "/settings/providers" })}
      />
      <IconButton
        icon="settings"
        label="Settings"
        onClick={() => void navigate({ to: "/settings" })}
      />
    </div>
  );
}

function Rail({ stage }: { readonly stage: DocsStage | null }) {
  const ref = stage?.threadRef ?? null;
  const surface = useRightPanelStore((state) =>
    ref === null ? null : (selectActiveRightPanelSurface(state.byThreadKey, ref)?.kind ?? null),
  );
  const blocked = ref === null || stage?.projectRef == null;
  const panel = (kind: DocsPanel, icon: IconName, label: string) => (
    <IconButton
      side="left"
      className="docs-app"
      icon={icon}
      label={label}
      active={surface === kind}
      disabled={blocked}
      onClick={() => toggleDocsPanel(ref, kind)}
    />
  );
  return (
    <aside className="docs-rail" aria-label="Side panel">
      {panel("files", "folder", "Files")}
      {panel("diff", "difference", "Diff")}
      <IconButton
        side="left"
        className="docs-app"
        icon="terminal"
        label="Terminal"
        active={stage?.terminalOpen === true}
        disabled={blocked}
        onClick={() => stage?.toggleTerminal()}
      />
      {panel("preview", "language", "Browser")}
      <hr />
      <IconButton
        side="left"
        icon="add"
        label="Open the side panel"
        disabled={ref === null}
        onClick={() => stage?.toggleRightPanel()}
      />
    </aside>
  );
}

/** The browser and the document's own bars around T3 Code. */
export function DocsWindow() {
  const stage = useDocsStore((state) => state.stage);
  const toggleDecoy = useDocsStore((state) => state.toggleDecoy);
  const comments = useDocsComments();
  const actions = useDocsThreadActions(stage);
  const navigate = useNavigate();
  const ref = stage?.threadRef ?? null;
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- window keydown listener that hides everything on its shortcut
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const toggles =
        event.key === "." && event.metaKey !== event.ctrlKey && !event.shiftKey && !event.altKey;
      if (toggles) event.preventDefault();
      // Nothing behind the harmless document may react to the keyboard.
      if (toggles || useDocsStore.getState().decoy) event.stopImmediatePropagation();
      if (toggles && !event.repeat) toggleDecoy();
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [toggleDecoy]);
  return (
    <>
      <div className="docs-window">
        <DocsTabs stage={stage} onNew={actions.create} />
        <DocsAddress>/document/d/1tOtaLLy-w0rKiNg-HaRd/edit</DocsAddress>
        <header className="docs-head">
          <DocsLogo />
          <div className="docs-name">
            <div>
              {stage === null ? (
                <span className="docs-title">T3 Docs</span>
              ) : (
                <>
                  <DocsTitle key={ref?.threadId ?? "draft"} stage={stage} actions={actions} />
                  <DocsStatus stage={stage} />
                </>
              )}
            </div>
            <DocsMenus stage={stage} actions={actions} />
          </div>
          <span className="docs-space" />
          <DocsSlotTarget name="people" className="docs-people" />
          <IconButton
            icon="history"
            label="Version history (diff)"
            disabled={ref === null || stage?.projectRef == null}
            onClick={() => toggleDocsPanel(ref, "diff")}
          />
          <IconButton
            icon="comment"
            label={comments.shown ? "Hide comments" : "Show comments"}
            active={comments.shown}
            onClick={comments.toggle}
          />
          <DocsSlotTarget name="share" />
          <SharedTooltipTrigger
            side="bottom"
            label={`${DOCS_OPERATOR} (settings)`}
            render={
              <button
                type="button"
                className="docs-avatar docs-me"
                aria-label="Settings"
                onClick={() => void navigate({ to: "/settings" })}
              />
            }
          >
            {DOCS_OPERATOR.slice(0, 1).toUpperCase()}
          </SharedTooltipTrigger>
        </header>
        <DocsToolbar />
      </div>
      <Rail stage={stage} />
      <DocsSlotTarget name="count" className="docs-count-slot" />
      <DocsDecoy />
    </>
  );
}
