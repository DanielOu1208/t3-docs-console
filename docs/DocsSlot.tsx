import { createContext, use, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { DOCS_CONSOLE } from "./console";
import { useDocsStore, type DocsSlotName } from "./docsStore";

/** True inside the window's own chat, and false in side chats and popped-out windows. */
export const DocsMainChat = createContext(false);

/** Moves a chat control into the document window's bars. Side chats keep it where it was. */
export function DocsSlot({
  name,
  children,
}: {
  readonly name: DocsSlotName;
  readonly children: ReactNode;
}) {
  const main = use(DocsMainChat);
  const element = useDocsStore((state) => state.slots[name]);
  if (!DOCS_CONSOLE || !main || element == null) return children;
  return createPortal(children, element);
}

export function DocsSlotTarget({
  name,
  className,
}: {
  readonly name: DocsSlotName;
  readonly className?: string;
}) {
  const setSlot = useDocsStore((state) => state.setSlot);
  return (
    <div
      className={className}
      ref={(element) => {
        setSlot(name, element);
        return () => setSlot(name, null);
      }}
    />
  );
}
