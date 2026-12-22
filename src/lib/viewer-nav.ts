// The photo viewer's keys and its place in the browser history.

/** The photo a key moves to, or undefined when the key does nothing. */
export function keyTarget(
  key: string,
  index: number,
  count: number,
): number | undefined {
  if (key === "ArrowLeft") return (index - 1 + count) % count;
  if (key === "ArrowRight") return (index + 1) % count;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
}

type PageHistory = Pick<
  History,
  "state" | "pushState" | "replaceState" | "back"
>;

/**
 * An open photo is one step in the history, so Back closes it and stays on
 * the page. The step holds the photo's index; the URL never changes.
 */
export function viewerHistory(
  history: PageHistory,
  viewer: { open(index: number): void; close(): void },
) {
  const index = (): number | undefined => history.state?.viewer;
  return {
    opened: (i: number) => history.pushState({ viewer: i }, ""),
    moved: (i: number) => history.replaceState({ viewer: i }, ""),
    /** Closed by Escape or the button: drop the step it added. */
    closed: () => {
      if (index() !== undefined) history.back();
    },
    /** After Back or Forward, and once on load (a reload keeps the step). */
    popped: () => {
      const i = index();
      if (i === undefined) viewer.close();
      else viewer.open(i);
    },
  };
}
