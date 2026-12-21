export const SITE_NAME = "Jason Jeremy Wijadi";

/** The browser tab title: "Jason Jeremy - Work". The home page is Home. */
export function pageTitle(title = "Home") {
  return `Jason Jeremy - ${title}`;
}

export const NAV = [
  { href: "/", label: "Home" },
  { href: "/work", label: "Work" },
  { href: "/writing", label: "Writing" },
  { href: "/photos", label: "Photos" },
  { href: "/about", label: "About" },
] as const;

export const ELSEWHERE = [
  { href: "https://www.linkedin.com/in/jason-jw", label: "LinkedIn" },
  { href: "https://github.com/digaji", label: "GitHub" },
] as const;

/** The nav entry a path belongs to: /writing/some-post lights up Writing. */
export function currentNav(pathname: string) {
  const first = `/${pathname.split("/")[1] ?? ""}`;
  return NAV.find((n) => n.href === first);
}
