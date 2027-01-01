import { observeResize } from "../lib/observeResize";

/** Space between two comments. */
const GAP = 8;
/** How far a comment may hang below its row. The list draws rows only this close to the window. */
const MAX_HANG = 240;

interface Listing {
  readonly ids: ReadonlyArray<{ readonly id: string }>;
  readonly room: HTMLElement;
}

interface Box {
  readonly grid: HTMLElement;
  readonly order: number;
  readonly id: string;
  readonly page: number;
  readonly comments: HTMLElement | null;
  readonly height: number;
}

const listings = new Map<Element, Listing>();
/** What hung into each row from above, so cards stay put once the rows above leave the list. */
const hangs = new WeakMap<Element, Map<string, number>>();
const resized = new Set<Element>();

const scrollerOf = (element: Element) => element.closest(".messages-timeline-scroll");

function setStyle(element: HTMLElement, name: string, value: string): void {
  if (element.style.getPropertyValue(name) === value) return;
  if (value === "") element.style.removeProperty(name);
  else element.style.setProperty(name, value);
}

/** Moves comments down only as far as the comment above needs, and never moves the text. */
function floatComments(scroller: Element): void {
  const listing = listings.get(scroller);
  if (listing === undefined) return;
  const grids = [...scroller.querySelectorAll<HTMLElement>(".docs-grid")];
  const side =
    scroller.closest<HTMLElement>("[data-docs-console]")?.dataset.docsComments === "side";
  if (!side) {
    for (const grid of grids) setStyle(grid, "min-height", "");
    setStyle(listing.room, "height", "");
    return;
  }
  const orders = new Map(listing.ids.map(({ id }, index) => [id, index]));
  const boxes = grids
    .map((grid): Box => {
      const id = grid.dataset.docsGrid ?? "";
      const comments = grid.querySelector<HTMLElement>(":scope > .docs-comments");
      return {
        grid,
        id,
        order: orders.get(id) ?? listing.ids.length,
        page: grid.querySelector<HTMLElement>(":scope > .docs-page")?.offsetHeight ?? 0,
        comments,
        height: comments?.offsetHeight ?? 0,
      };
    })
    .toSorted((a, b) => a.order - b.order);
  const known = hangs.get(scroller) ?? new Map<string, number>();
  hangs.set(scroller, known);
  let hang = known.get(boxes[0]?.id ?? "") ?? 0;
  const last = listing.ids.length - 1;
  for (const { grid, id, order, page, comments, height } of boxes) {
    known.set(id, hang);
    if (comments !== null) setStyle(comments, "top", `${hang}px`);
    const end = height === 0 ? hang : hang + height + GAP;
    const least = order < last && end - page > MAX_HANG ? end - MAX_HANG : 0;
    setStyle(grid, "min-height", least === 0 ? "" : `${least}px`);
    hang = Math.max(0, end - Math.max(page, least));
  }
  if ((boxes.at(-1)?.order ?? -1) >= last) {
    setStyle(listing.room, "height", hang === 0 ? "" : `${hang}px`);
  }
}

function floatResized(): void {
  const scrollers = new Set([...resized].map(scrollerOf));
  resized.clear();
  for (const scroller of scrollers) if (scroller !== null) floatComments(scroller);
}

/** Follows the size of a page part or a comment stack for as long as it is mounted. */
export function trackDocsBox(element: HTMLElement | null) {
  if (element === null) return;
  return observeResize(element, () => {
    // Many boxes resize at once. A microtask still runs before the paint.
    if (resized.size === 0) queueMicrotask(floatResized);
    resized.add(element);
  });
}

/** Tells the comments which rows the list has, and where to keep room for the last ones. */
export function listDocsRows(room: HTMLElement, ids: Listing["ids"]) {
  const scroller = scrollerOf(room);
  if (scroller === null) return;
  listings.set(scroller, { ids, room });
  floatComments(scroller);
  return () => {
    listings.delete(scroller);
  };
}

/** Lays the comments out again after the page changed between wide and narrow. */
export function refloatDocs(column: Element): void {
  for (const scroller of listings.keys()) if (column.contains(scroller)) floatComments(scroller);
}
