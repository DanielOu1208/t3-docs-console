import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { DECOY_TITLE, DOCS_OPERATOR } from "./console";
import { DocsIcon } from "./DocsIcon";
import { useDocsStore } from "./docsStore";
import type { IconName } from "./icons";

const TOOLS: ReadonlyArray<IconName | "|" | "size" | string> = [
  "search",
  "undo",
  "redo",
  "print",
  "spellcheck",
  "format_paint",
  "100%",
  "|",
  "Normal text",
  "|",
  "Arial",
  "|",
  "remove",
  "size",
  "add",
  "|",
  "format_bold",
  "format_italic",
  "strikethrough_s",
  "|",
  "link",
  "add_comment",
  "image",
  "|",
  "checklist",
  "format_list_bulleted",
  "format_list_numbered",
  "format_clear",
];
const WORDS = new Set(["100%", "Normal text", "Arial"]);

function Pill({
  tone,
  children,
}: {
  readonly tone: "busy" | "none";
  readonly children: ReactNode;
}) {
  return (
    <span className="docs-pill" data-tone={tone}>
      {children}
    </span>
  );
}

function DecoyDocument() {
  return (
    <div className="docs-decoy-page">
      <h1>Q3 Planning Notes</h1>
      <p className="docs-byline">DRAFT v4. Please do not share (shared with 214 people)</p>
      <h2>Overview</h2>
      <p>
        This document outlines our high-level approach to Q3. The goal is to align on priorities
        before we align on goals. Detailed plans will follow in a separate document, which will link
        back to this one.
      </p>
      <h2>Goals</h2>
      <ul>
        <li>Increase cross-team visibility into visibility efforts</li>
        <li>Reduce the number of meetings (meeting to discuss: Thursday)</li>
        <li>Finalize the Q2 plan</li>
      </ul>
      <h2>Timeline</h2>
      <table>
        <tbody>
          <tr>
            <th>Workstream</th>
            <th>Owner</th>
            <th>Status</th>
            <th>Due</th>
          </tr>
          <tr>
            <td>Discovery</td>
            <td>TBD</td>
            <td>
              <Pill tone="busy">In progress</Pill>
            </td>
            <td>End of Q3</td>
          </tr>
          <tr>
            <td>Alignment</td>
            <td>Everyone</td>
            <td>
              <Pill tone="busy">In progress</Pill>
            </td>
            <td>Ongoing</td>
          </tr>
          <tr>
            <td>Execution</td>
            <td>TBD</td>
            <td>
              <Pill tone="none">Not started</Pill>
            </td>
            <td>Q4</td>
          </tr>
        </tbody>
      </table>
      <h2>Risks</h2>
      <p>We may run out of quarter. Mitigation: start planning Q4 early.</p>
      <h2>Open questions</h2>
      <ul>
        <li>Who owns this document?</li>
        <li>Is “alignment” a deliverable? (parked)</li>
      </ul>
      <h2>Next steps</h2>
      <p>Schedule a follow-up to review these notes. Circulate v5 once v4 has been read.</p>
    </div>
  );
}

function DecoyWindow({ onClose }: { readonly onClose: () => void }) {
  return (
    <div className="docs-decoy" role="document" aria-label={DECOY_TITLE}>
      <div className="docs-window">
        <div className="docs-strip">
          <div className="docs-tabs">
            {[DECOY_TITLE, "Budget FINAL v2 (use this)", "Weekly sync: agenda TBD"].map(
              (title, index) => (
                <div key={title} className="docs-tab" data-active={index === 0 ? "" : undefined}>
                  <button type="button" tabIndex={-1}>
                    <span
                      aria-hidden
                      className="docs-sheet"
                      data-app={["doc", "sheet", "calendar"][index]}
                    />
                    <span>{title}</span>
                  </button>
                  <button type="button" tabIndex={-1} aria-hidden>
                    <DocsIcon name="close" />
                  </button>
                </div>
              ),
            )}
          </div>
          <span className="docs-new-tab">
            <DocsIcon name="add" />
          </span>
        </div>
        <div className="docs-address">
          <DocsIcon name="arrow_back" />
          <DocsIcon name="arrow_forward" />
          <DocsIcon name="refresh" />
          <span className="docs-omnibox">
            <DocsIcon name="tune" />
            <span>
              <b>docs.t3.code</b>/document/d/1tOtaLLy-w0rKiNg-HaRd/edit
            </span>
          </span>
          <DocsIcon name="extension" />
          <DocsIcon name="more_vert" />
        </div>
        <header className="docs-head">
          <button type="button" className="docs-logo" aria-label="Back to work" onClick={onClose}>
            <span aria-hidden>T3</span>
          </button>
          <div className="docs-name">
            <div>
              <span className="docs-title">{DECOY_TITLE}</span>
              <DocsIcon name="star" />
              <DocsIcon name="drive_file_move" />
              <DocsIcon name="cloud_done" />
            </div>
            <nav className="docs-menus">
              {["File", "Edit", "View", "Insert", "Format", "Tools", "Extensions", "Help"].map(
                (menu) => (
                  <span key={menu}>{menu}</span>
                ),
              )}
            </nav>
          </div>
          <span className="docs-space" />
          <DocsIcon name="history" />
          <DocsIcon name="comment" />
          <span className="docs-share">
            <DocsIcon name="lock" />
            Share
            <DocsIcon name="arrow_drop_down" />
          </span>
          <span className="docs-avatar docs-me">{DOCS_OPERATOR.slice(0, 1).toUpperCase()}</span>
        </header>
        <div className="docs-toolbar">
          {TOOLS.map((tool, index) =>
            tool === "|" ? (
              // oxlint-disable-next-line react/no-array-index-key -- a fixed picture of a toolbar
              <u key={index} />
            ) : tool === "size" ? (
              <span key={tool} className="docs-size">
                11
              </span>
            ) : WORDS.has(tool) ? (
              <span key={tool} className="docs-dropdown">
                {tool}
                <DocsIcon name="arrow_drop_down" />
              </span>
            ) : (
              <DocsIcon key={tool} name={tool as IconName} />
            ),
          )}
          <span className="docs-space" />
          <span className="docs-dropdown">
            <DocsIcon name="edit" />
            Editing
            <DocsIcon name="arrow_drop_down" />
          </span>
        </div>
      </div>
      <div className="docs-decoy-body">
        <div className="docs-decoy-tabs">
          <h4>
            Document tabs
            <DocsIcon name="add" />
          </h4>
          <p data-active>
            <DocsIcon name="description" />
            Overview
          </p>
          <ul>
            <li data-active>Goals</li>
            <li>Timeline</li>
            <li>Risks</li>
          </ul>
          {["Goals (old)", "Budget", "Parking lot", "Copy of Overview"].map((tab) => (
            <p key={tab}>
              <DocsIcon name="description" />
              {tab}
            </p>
          ))}
        </div>
        <div className="docs-decoy-scroll">
          <DecoyDocument />
        </div>
        <div className="docs-rail">
          {(["calendar_month", "lightbulb", "task_alt", "person"] as const).map((icon) => (
            <span key={icon} className="docs-app" data-icon={icon}>
              <DocsIcon name={icon} />
            </span>
          ))}
          <hr />
          <DocsIcon name="add" />
        </div>
      </div>
      <span className="docs-count">
        1,204 words <DocsIcon name="arrow_drop_down" />
      </span>
    </div>
  );
}

/** Covers everything with a harmless document. The thread behind it stays mounted and keeps going. */
export function DocsDecoy() {
  const shown = useDocsStore((state) => state.decoy);
  const toggle = useDocsStore((state) => state.toggleDecoy);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- keeps the keyboard and the mouse out of the hidden app
  useEffect(() => {
    if (!shown) return;
    const focused = document.activeElement;
    const app = document.getElementById("root");
    // Typing would otherwise move the focus back into the message box.
    if (app !== null) app.inert = true;
    document.documentElement.dataset.docsDecoy = "";
    return () => {
      delete document.documentElement.dataset.docsDecoy;
      if (app !== null) app.inert = false;
      if (focused instanceof HTMLElement && focused.isConnected) focused.focus();
    };
  }, [shown]);
  return shown ? createPortal(<DecoyWindow onClose={toggle} />, document.body) : null;
}
