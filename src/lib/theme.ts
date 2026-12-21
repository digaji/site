// The light/dark choice. No stored choice means the visitor's system decides.
export type Theme = "light" | "dark";

/** A value read from storage, if it is one of the two themes. */
export function storedTheme(value: string | null): Theme | undefined {
  return value === "light" || value === "dark" ? value : undefined;
}

export function nextTheme(current: Theme): Theme {
  return current === "dark" ? "light" : "dark";
}
