import { invalidTakenAt } from "./taken-at";

interface Save {
  collection: string;
  isNew: boolean;
  content: Record<string, unknown>;
}

/** Why a save must be refused, as a message for the editor, or undefined. */
export async function rejectSave(
  { collection, isNew, content }: Save,
  siteEntryExists: () => Promise<boolean>,
): Promise<string | undefined> {
  if (collection === "settings" && isNew && (await siteEntryExists()))
    return "The site already has its entry. Edit that one instead.";
  if (collection === "series" && Array.isArray(content.photos)) {
    const photo = invalidTakenAt(content.photos);
    if (photo)
      return `Photo ${photo}: write "Taken at" like 2026-11-01 15:57, or leave it empty.`;
  }
}
