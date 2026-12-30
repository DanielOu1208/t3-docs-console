import type { IconName } from "./icons";

export type Animal = "capybara" | "axolotl" | "frog" | "penguin" | "fox" | "koala";

export const MAIN_ANIMAL: Animal = "capybara";
const HELPERS: ReadonlyArray<Animal> = ["axolotl", "frog", "penguin", "fox", "koala"];

export const ANIMAL_NAME: Record<Animal, string> = {
  capybara: "Anonymous Capybara",
  axolotl: "Anonymous Axolotl",
  frog: "Anonymous Frog",
  penguin: "Anonymous Penguin",
  fox: "Anonymous Fox",
  koala: "Anonymous Koala",
};

/** A helper keeps its animal: the pick depends on its id alone. */
export function helperAnimal(id: string): Animal {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0;
  return HELPERS[hash % HELPERS.length]!;
}

interface VerbWords {
  readonly past: string;
  readonly present: string;
  readonly icon: IconName;
}

const WORDS: Record<string, VerbWords> = {
  READ: { past: "Read", present: "Reading", icon: "visibility" },
  FIND: { past: "Searched for", present: "Searching for", icon: "search" },
  LIST: { past: "Listed", present: "Listing", icon: "folder" },
  WEB: { past: "Looked up", present: "Looking up", icon: "language" },
  GET: { past: "Fetched", present: "Fetching", icon: "language" },
  EDIT: { past: "Replaced text in", present: "Replacing text in", icon: "edit" },
  NEW: { past: "Added", present: "Adding", icon: "add" },
  DEL: { past: "Deleted", present: "Deleting", icon: "remove" },
  RUN: { past: "Ran", present: "Running", icon: "terminal" },
  TEST: { past: "Tested with", present: "Testing with", icon: "done_all" },
  PLAN: { past: "Updated the", present: "Updating the", icon: "checklist" },
  TASKS: { past: "Updated the", present: "Updating the", icon: "checklist" },
  AGENT: { past: "Asked a helper about", present: "Waiting on a helper for", icon: "group" },
  OPEN: { past: "Opened", present: "Opening", icon: "description" },
};
const OTHER: VerbWords = { past: "Used", present: "Using", icon: "build" };

export const verbWords = (verb: string): VerbWords => WORDS[verb] ?? OTHER;

/** A failed command still ran, but a failed edit changed nothing, so it must not read as done. */
export const failedWords = (verb: string): string =>
  verb === "RUN" || verb === "TEST"
    ? verbWords(verb).past
    : `Tried ${verbWords(verb).present.toLowerCase()}`;
