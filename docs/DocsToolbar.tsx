import type { Editor } from "@tiptap/core";
import { useEditorState } from "@tiptap/react";

import { Menu, MenuItem, MenuPopup, MenuTrigger } from "../components/ui/menu";
import { SharedTooltipTrigger } from "../components/ui/shared-tooltip";
import { useClientSettings } from "../hooks/useSettings";
import { attachDocsFile, formatDocs, openDocsSearch, stepDocsFontSize } from "./docsActions";
import { DocsIcon } from "./DocsIcon";
import { DocsSlotTarget } from "./DocsSlot";
import { useDocsStore } from "./docsStore";
import type { IconName } from "./icons";

/** T3 Code's normal text size reads as 11, the size a new document starts with. */
const SIZE_OFFSET = 5;

function Tool({
  icon,
  label,
  active = false,
  disabled = false,
  onClick,
}: {
  readonly icon: IconName;
  readonly label: string;
  readonly active?: boolean | undefined;
  readonly disabled?: boolean;
  readonly onClick: () => void;
}) {
  return (
    <SharedTooltipTrigger
      side="bottom"
      label={label}
      render={
        <button
          type="button"
          className="docs-icon-button"
          aria-label={label}
          aria-pressed={active}
          disabled={disabled}
          // Keeps the selection in the message box, which the button is about to format.
          onPointerDown={(event) => event.preventDefault()}
          onClick={onClick}
        />
      }
    >
      <DocsIcon name={icon} />
    </SharedTooltipTrigger>
  );
}

const STYLES = [
  { label: "Normal text", level: null },
  { label: "Heading 1", level: 1 },
  { label: "Heading 2", level: 2 },
  { label: "Heading 3", level: 3 },
] as const;

function FormatTools({ editor }: { readonly editor: Editor | null }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: current }) =>
      current === null
        ? null
        : {
            level: STYLES.find(
              ({ level }) => level !== null && current.isActive("heading", { level }),
            )?.level,
            bold: current.isActive("bold"),
            italic: current.isActive("italic"),
            strike: current.isActive("strike"),
            code: current.isActive("code"),
            quote: current.isActive("blockquote"),
            tasks: current.isActive("taskList"),
            bullets: current.isActive("bulletList"),
            numbers: current.isActive("orderedList"),
          },
  });
  const off = editor === null;
  const size = useClientSettings((settings) => settings.fontSizeInterface);
  return (
    <>
      <Menu>
        <MenuTrigger
          disabled={off}
          render={<button type="button" className="docs-dropdown docs-styles" />}
        >
          {STYLES.find(({ level }) => level === (state?.level ?? null))?.label}
          <DocsIcon name="arrow_drop_down" />
        </MenuTrigger>
        <MenuPopup align="start" width="content">
          {STYLES.map(({ label, level }) => (
            <MenuItem
              key={label}
              onClick={() =>
                formatDocs((chain) =>
                  level === null ? chain.setParagraph() : chain.setHeading({ level }),
                )
              }
            >
              <span className="docs-style-name" data-level={level ?? undefined}>
                {label}
              </span>
            </MenuItem>
          ))}
        </MenuPopup>
      </Menu>
      <u />
      <DocsSlotTarget name="model" className="docs-model-slot" />
      <u />
      <Tool icon="remove" label="Smaller text" onClick={() => stepDocsFontSize(-1)} />
      <output className="docs-size" aria-label="Text size">
        {size - SIZE_OFFSET}
      </output>
      <Tool icon="add" label="Larger text" onClick={() => stepDocsFontSize(1)} />
      <u />
      <Tool
        icon="format_bold"
        label="Bold (⌘B)"
        active={state?.bold}
        disabled={off}
        onClick={() => formatDocs((chain) => chain.toggleBold())}
      />
      <Tool
        icon="format_italic"
        label="Italic (⌘I)"
        active={state?.italic}
        disabled={off}
        onClick={() => formatDocs((chain) => chain.toggleItalic())}
      />
      <Tool
        icon="strikethrough_s"
        label="Strikethrough"
        active={state?.strike}
        disabled={off}
        onClick={() => formatDocs((chain) => chain.toggleStrike())}
      />
      <Tool
        icon="code"
        label="Code"
        active={state?.code}
        disabled={off}
        onClick={() => formatDocs((chain) => chain.toggleCode())}
      />
      <span className="docs-more-tools">
        <u />
        <Tool icon="image" label="Insert a file or image" disabled={off} onClick={attachDocsFile} />
        <Tool
          icon="format_quote"
          label="Quote"
          active={state?.quote}
          disabled={off}
          onClick={() => formatDocs((chain) => chain.toggleBlockquote())}
        />
        <Tool
          icon="checklist"
          label="Checklist"
          active={state?.tasks}
          disabled={off}
          onClick={() => formatDocs((chain) => chain.toggleTaskList())}
        />
        <Tool
          icon="format_list_bulleted"
          label="Bulleted list"
          active={state?.bullets}
          disabled={off}
          onClick={() => formatDocs((chain) => chain.toggleBulletList())}
        />
        <Tool
          icon="format_list_numbered"
          label="Numbered list"
          active={state?.numbers}
          disabled={off}
          onClick={() => formatDocs((chain) => chain.toggleOrderedList())}
        />
        <Tool
          icon="format_clear"
          label="Clear formatting"
          disabled={off}
          onClick={() => formatDocs((chain) => chain.unsetAllMarks().clearNodes())}
        />
      </span>
    </>
  );
}

/** Formats the message you are writing, and holds the model and the permissions. */
export function DocsToolbar() {
  const editor = useDocsStore((state) => state.editor);
  return (
    <div className="docs-toolbar" role="toolbar" aria-label="Formatting">
      <Tool icon="search" label="Search the menus (⌘K)" onClick={openDocsSearch} />
      <Tool
        icon="undo"
        label="Undo (⌘Z)"
        disabled={editor === null}
        onClick={() => formatDocs((chain) => chain.undo())}
      />
      <Tool
        icon="redo"
        label="Redo (⇧⌘Z)"
        disabled={editor === null}
        onClick={() => formatDocs((chain) => chain.redo())}
      />
      <u />
      <FormatTools editor={editor} />
      <span className="docs-space" />
      <DocsSlotTarget name="mode" className="docs-mode-slot" />
    </div>
  );
}
