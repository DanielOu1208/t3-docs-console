import { observeVisibleAnimation } from "../lib/visibleAnimation";
import { DocsIcon } from "./DocsIcon";

const TURNING = "motion-safe:visible-animate-spin";

/** A ring that turns while it is on screen. */
export function DocsSpinner({ label }: { readonly label?: string }) {
  return (
    <i
      ref={observeVisibleAnimation}
      className={`docs-spinner ${TURNING}`}
      {...(label === undefined ? { "aria-hidden": true } : { role: "img", "aria-label": label })}
    />
  );
}

/** The two arrows beside “Saving…”. */
export function DocsSyncing() {
  return (
    <span ref={observeVisibleAnimation} className={`docs-syncing ${TURNING}`}>
      <DocsIcon name="sync" />
    </span>
  );
}
