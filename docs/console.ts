/** Off in tests, which check the stock theme and layout this skin replaces. */
export const DOCS_CONSOLE: boolean = import.meta.env.MODE !== "test";

/** Your name on the account button, set at build time. */
export const DOCS_OPERATOR: string = import.meta.env.VITE_DOCS_OPERATOR?.trim() || "You";

/** What an unsent thread is called. */
export const UNTITLED = "Untitled document";

/** The harmless document that hides the window. */
export const DECOY_TITLE = "Q3 Planning Notes (DRAFT v4)";
