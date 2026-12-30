import { useEffect, use } from "react";

import type { TimelineMinimapItem } from "../components/chat/timelineMinimapItems";
import { useStableCallback } from "../hooks/useStableCallback";
import { DOCS_CONSOLE } from "./console";
import { DocsMainChat } from "./DocsSlot";
import { useDocsStore } from "./docsStore";

const MAX_HEADINGS = 40;

/** Hands the open thread's headings to the thread list, which shows them under its row. */
export function DocsOutlinePublisher({
  items,
  threadKey,
  onSelect,
}: {
  readonly items: ReadonlyArray<TimelineMinimapItem>;
  readonly threadKey: string;
  readonly onSelect: (index: number) => void;
}) {
  const main = use(DocsMainChat);
  const setOutline = useDocsStore((state) => state.setOutline);
  const go = useStableCallback(onSelect);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- hands the headings to the thread list, which renders outside the chat
  useEffect(() => {
    if (!DOCS_CONSOLE || !main) return;
    setOutline({
      threadKey,
      go,
      headings: items.slice(-MAX_HEADINGS).map((item) => ({
        id: item.id,
        index: item.rowIndex,
        text: item.userText?.trim().split("\n", 1)[0] || "Attachment",
      })),
    });
  });
  return null;
}

/** The open thread's headings, under its row. */
export function DocsOutline({ threadKey }: { readonly threadKey: string }) {
  const outline = useDocsStore((state) =>
    state.outline?.threadKey === threadKey ? state.outline : null,
  );
  if (outline === null || outline.headings.length === 0) return null;
  return (
    <ul className="docs-outline" aria-label="Outline">
      {outline.headings.map((heading) => (
        <li key={heading.id}>
          <button type="button" dir="auto" onClick={() => outline.go(heading.index)}>
            {heading.text}
          </button>
        </li>
      ))}
    </ul>
  );
}
