type Kind = "role" | "project" | "community" | "education";

const LABELS: Record<Kind, string> = {
  role: "Roles",
  project: "Projects",
  community: "Community",
  education: "Education",
};

interface WorkLike {
  kind: Kind;
  start_year: number;
  current?: boolean;
}

/** Work entries grouped by kind in page order, current first, then newest. */
export function groupWork<T extends WorkLike>(items: T[]) {
  const sorted = items.toSorted(
    (a, b) =>
      Number(Boolean(b.current)) - Number(Boolean(a.current)) ||
      b.start_year - a.start_year,
  );
  return (Object.keys(LABELS) as Kind[])
    .map((kind) => ({
      kind,
      label: LABELS[kind],
      items: sorted.filter((i) => i.kind === kind),
    }))
    .filter((g) => g.items.length > 0);
}
