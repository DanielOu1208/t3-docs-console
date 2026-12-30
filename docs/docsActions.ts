import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import type { Editor } from "@tiptap/core";

import { openCommandPalette } from "../commandPaletteBus";
import { getClientSettings, updateClientSettings } from "../hooks/useSettings";
import { selectActiveRightPanelSurface, useRightPanelStore } from "../rightPanelStore";
import { useDocsStore } from "./docsStore";

export type DocsPanel = "files" | "diff" | "preview";

/** Opens a side panel, or closes it when it already shows. */
export function toggleDocsPanel(threadRef: ScopedThreadRef | null, kind: DocsPanel): void {
  if (threadRef === null) return;
  const store = useRightPanelStore.getState();
  if (selectActiveRightPanelSurface(store.byThreadKey, threadRef)?.kind === kind) {
    store.close(threadRef);
  } else if (kind === "preview") store.openBrowser(threadRef, null);
  else store.open(threadRef, kind);
}

export const openDocsSearch = () => openCommandPalette();

/** Runs one formatting step on the message box and keeps the cursor there. */
export function formatDocs(step: (chain: ReturnType<Editor["chain"]>) => typeof chain): void {
  const editor = useDocsStore.getState().editor;
  if (editor !== null) step(editor.chain().focus()).run();
}

export function attachDocsFile(): void {
  document
    .querySelector<HTMLButtonElement>(
      "[data-docs-main] [data-chat-composer-form] [data-docs-attach]",
    )
    ?.click();
}

const FONT_MIN = 12;
const FONT_MAX = 20;

export function stepDocsFontSize(by: 1 | -1): void {
  const next = getClientSettings().fontSizeInterface + by;
  if (next >= FONT_MIN && next <= FONT_MAX) void updateClientSettings({ fontSizeInterface: next });
}
