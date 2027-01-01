import type { ScopedProjectRef, ScopedThreadRef } from "@t3tools/contracts/environment";
import type { Editor } from "@tiptap/core";
import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { TaskListPlan } from "../session-logic";

export type DocsAgentState = "running" | "approval" | "input" | "failed" | "done" | "idle";

/** What the open thread tells the document window, which sits outside the chat. */
export interface DocsStage {
  readonly threadRef: ScopedThreadRef | null;
  readonly projectRef: ScopedProjectRef | null;
  readonly title: string;
  readonly agent: DocsAgentState;
  readonly workStartedAt: string | null;
  readonly requests: number;
  readonly plan: TaskListPlan | null;
  readonly terminalOpen: boolean;
  readonly toggleTerminal: () => void;
  readonly toggleRightPanel: () => void;
  readonly find: (() => void) | null;
  readonly copyLink: () => void;
}

export type DocsSlotName = "model" | "mode" | "share" | "count" | "people";

export interface DocsHeading {
  readonly id: string;
  readonly text: string;
  readonly index: number;
}

interface DocsState {
  readonly stage: DocsStage | null;
  readonly publish: (stage: DocsStage | null) => void;
  readonly slots: Readonly<Partial<Record<DocsSlotName, HTMLElement | null>>>;
  readonly setSlot: (name: DocsSlotName, element: HTMLElement | null) => void;
  readonly editor: Editor | null;
  readonly setEditor: (editor: Editor | null) => void;
  /** Your messages in the open thread, and how to scroll to one. */
  readonly outline: {
    readonly threadKey: string;
    readonly headings: ReadonlyArray<DocsHeading>;
    readonly go: (index: number) => void;
  } | null;
  readonly setOutline: (outline: DocsState["outline"]) => void;
  /** Steps shown in full on the page. Steps T3 Code can fold keep their own state. */
  readonly openLogs: ReadonlySet<string>;
  readonly toggleLog: (rowId: string) => void;
  readonly todoOpen: boolean;
  readonly toggleTodo: () => void;
  /** The harmless document that hides the whole window. */
  readonly decoy: boolean;
  readonly toggleDecoy: () => void;
  readonly closedTabs: ReadonlyMap<string, string>;
  readonly closeTab: (threadKey: string, updatedAt: string) => void;
}

function sameStage(a: DocsStage | null, b: DocsStage | null): boolean {
  if (a === null || b === null) return a === b;
  return (Object.keys(b) as Array<keyof DocsStage>).every((key) => Object.is(a[key], b[key]));
}

export const useDocsStore = create<DocsState>()((set, get) => ({
  stage: null,
  publish: (stage) => {
    if (!sameStage(get().stage, stage)) set({ stage });
  },
  slots: {},
  setSlot: (name, element) => {
    if (get().slots[name] !== element) set({ slots: { ...get().slots, [name]: element } });
  },
  editor: null,
  setEditor: (editor) => set({ editor }),
  outline: null,
  setOutline: (outline) => {
    const known = get().outline;
    const same =
      known !== null &&
      outline !== null &&
      known.threadKey === outline.threadKey &&
      known.headings.length === outline.headings.length &&
      known.headings.every((heading, index) => {
        const next = outline.headings[index];
        return heading.id === next?.id && heading.index === next.index;
      });
    if (!same) set({ outline });
  },
  openLogs: new Set(),
  toggleLog: (rowId) =>
    set((state) => {
      const openLogs = new Set(state.openLogs);
      if (!openLogs.delete(rowId)) openLogs.add(rowId);
      return { openLogs };
    }),
  todoOpen: false,
  toggleTodo: () => set((state) => ({ todoOpen: !state.todoOpen })),
  decoy: false,
  toggleDecoy: () => set((state) => ({ decoy: !state.decoy })),
  closedTabs: new Map(),
  closeTab: (threadKey, updatedAt) =>
    set((state) => ({ closedTabs: new Map(state.closedTabs).set(threadKey, updatedAt) })),
}));

/** Whether comments show beside the page. Remembered on this device. */
export const useDocsComments = create<{ shown: boolean; toggle: () => void }>()(
  persist((set) => ({ shown: true, toggle: () => set((state) => ({ shown: !state.shown })) }), {
    name: "t3code:docs:comments",
    version: 1,
  }),
);

/** Puts the cursor in the message box. */
export function focusDocsEditor(): void {
  useDocsStore.getState().editor?.commands.focus();
}
