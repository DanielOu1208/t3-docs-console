import { useNavigate } from "@tanstack/react-router";
import { Fragment, type ReactNode } from "react";

import {
  Menu,
  MenuCheckboxItem,
  MenuItem,
  MenuPopup,
  MenuSeparator,
  MenuShortcut,
  MenuTrigger,
} from "../components/ui/menu";
import { useSidebar } from "../components/ui/sidebar";
import { attachDocsFile, formatDocs, openDocsSearch, toggleDocsPanel } from "./docsActions";
import { useDocsComments, useDocsStore, type DocsStage } from "./docsStore";
import type { DocsThreadActions } from "./DocsTitle";

interface Item {
  readonly label: string;
  readonly keys?: string;
  readonly checked?: boolean;
  readonly disabled?: boolean;
  readonly run: () => void;
}

function DropMenu({
  label,
  groups,
}: {
  readonly label: string;
  readonly groups: ReadonlyArray<ReadonlyArray<Item>>;
}) {
  return (
    <Menu>
      <MenuTrigger render={<button type="button" />}>{label}</MenuTrigger>
      <MenuPopup align="start" width="content">
        {groups.map((group, index) => (
          <Fragment key={group[0]?.label}>
            {index > 0 ? <MenuSeparator /> : null}
            {group.map((item) => {
              const content: ReactNode = (
                <>
                  {item.label}
                  {item.keys === undefined ? null : <MenuShortcut>{item.keys}</MenuShortcut>}
                </>
              );
              return item.checked === undefined ? (
                <MenuItem key={item.label} disabled={item.disabled} onClick={item.run}>
                  {content}
                </MenuItem>
              ) : (
                <MenuCheckboxItem
                  key={item.label}
                  checked={item.checked}
                  disabled={item.disabled}
                  onCheckedChange={item.run}
                >
                  {content}
                </MenuCheckboxItem>
              );
            })}
          </Fragment>
        ))}
      </MenuPopup>
    </Menu>
  );
}

/** The menu bar. Every entry does what it says in T3 Code. */
export function DocsMenus({
  stage,
  actions,
}: {
  readonly stage: DocsStage | null;
  readonly actions: DocsThreadActions;
}) {
  const navigate = useNavigate();
  const { open: tabsShown, toggleSidebar } = useSidebar();
  const comments = useDocsComments();
  const toggleDecoy = useDocsStore((state) => state.toggleDecoy);
  const editable = useDocsStore((state) => state.editor !== null);
  const threadRef = stage?.threadRef ?? null;
  const noThread = threadRef === null;
  const noFiles = noThread || stage?.projectRef == null;
  const text = !editable;
  return (
    <nav className="docs-menus" aria-label="Menus">
      <DropMenu
        label="File"
        groups={[
          [
            { label: "New document", run: actions.create },
            { label: "Open…", keys: "⌘K", run: openDocsSearch },
          ],
          [
            { label: "Rename", disabled: noThread, run: actions.rename },
            {
              label: actions.pinned ? "Remove star" : "Add star",
              disabled: noThread,
              run: actions.pin,
            },
            {
              label: actions.settled ? "Move out of Settled" : "Move to Settled",
              disabled: noThread,
              run: actions.settle,
            },
          ],
          [
            {
              label: "Version history (diff)",
              disabled: noFiles,
              run: () => toggleDocsPanel(threadRef, "diff"),
            },
          ],
        ]}
      />
      <DropMenu
        label="Edit"
        groups={[
          [
            { label: "Undo", keys: "⌘Z", disabled: text, run: () => formatDocs((c) => c.undo()) },
            { label: "Redo", keys: "⇧⌘Z", disabled: text, run: () => formatDocs((c) => c.redo()) },
          ],
          [
            { label: "Copy link", disabled: noThread, run: () => stage?.copyLink() },
            {
              label: "Find in document",
              disabled: stage?.find == null,
              run: () => stage?.find?.(),
            },
          ],
        ]}
      />
      <DropMenu
        label="View"
        groups={[
          [
            { label: "Show document tabs", checked: tabsShown, run: toggleSidebar },
            { label: "Show comments", checked: comments.shown, run: comments.toggle },
          ],
          [
            { label: "Files", disabled: noFiles, run: () => toggleDocsPanel(threadRef, "files") },
            {
              label: "Terminal",
              checked: stage?.terminalOpen === true,
              disabled: noFiles,
              run: () => stage?.toggleTerminal(),
            },
            {
              label: "Browser",
              disabled: noFiles,
              run: () => toggleDocsPanel(threadRef, "preview"),
            },
          ],
          [{ label: "Look busy", keys: "⌘.", run: toggleDecoy }],
        ]}
      />
      <DropMenu
        label="Insert"
        groups={[
          [{ label: "File or image", disabled: text, run: attachDocsFile }],
          [
            {
              label: "Checklist",
              disabled: text,
              run: () => formatDocs((c) => c.toggleTaskList()),
            },
            {
              label: "Code block",
              disabled: text,
              run: () => formatDocs((c) => c.toggleCodeBlock()),
            },
            {
              label: "Quote",
              disabled: text,
              run: () => formatDocs((c) => c.toggleBlockquote()),
            },
            {
              label: "Horizontal line",
              disabled: text,
              run: () => formatDocs((c) => c.setHorizontalRule()),
            },
          ],
        ]}
      />
      <DropMenu
        label="Format"
        groups={[
          [
            {
              label: "Bold",
              keys: "⌘B",
              disabled: text,
              run: () => formatDocs((c) => c.toggleBold()),
            },
            {
              label: "Italic",
              keys: "⌘I",
              disabled: text,
              run: () => formatDocs((c) => c.toggleItalic()),
            },
            {
              label: "Strikethrough",
              disabled: text,
              run: () => formatDocs((c) => c.toggleStrike()),
            },
          ],
          [
            {
              label: "Bulleted list",
              disabled: text,
              run: () => formatDocs((c) => c.toggleBulletList()),
            },
            {
              label: "Numbered list",
              disabled: text,
              run: () => formatDocs((c) => c.toggleOrderedList()),
            },
          ],
          [
            {
              label: "Clear formatting",
              disabled: text,
              run: () => formatDocs((c) => c.unsetAllMarks().clearNodes()),
            },
          ],
        ]}
      />
      <DropMenu
        label="Tools"
        groups={[
          [
            {
              label: "Scheduled tasks",
              run: () => void navigate({ to: "/settings/scheduled-tasks" }),
            },
            { label: "Usage", run: () => void navigate({ to: "/usage" }) },
          ],
          [{ label: "Settings", run: () => void navigate({ to: "/settings" }) }],
        ]}
      />
      <DropMenu
        label="Extensions"
        groups={[
          [
            {
              label: "Coding agents",
              run: () => void navigate({ to: "/settings/providers" }),
            },
            {
              label: "Integrations",
              run: () => void navigate({ to: "/settings/integrations" }),
            },
          ],
        ]}
      />
      <DropMenu
        label="Help"
        groups={[
          [
            {
              label: "Keyboard shortcuts",
              run: () => void navigate({ to: "/settings/keybindings" }),
            },
            { label: "About T3 Code", run: () => void navigate({ to: "/settings/about" }) },
          ],
        ]}
      />
    </nav>
  );
}
