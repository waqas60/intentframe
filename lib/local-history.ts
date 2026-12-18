export interface SavedSiteEntry {
  siteId: string;
  accessToken: string;
  url: string;
  goal: string;
  lastAuditId?: string;
  addedAt: number;
}

const STORAGE_KEY = "intentframe.sites.v1";
const MAX_SAVED_SITES = 50;

export function readSavedSites(): SavedSiteEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (entry): entry is SavedSiteEntry =>
          typeof entry === "object" &&
          entry !== null &&
          typeof (entry as SavedSiteEntry).siteId === "string" &&
          typeof (entry as SavedSiteEntry).accessToken === "string" &&
          typeof (entry as SavedSiteEntry).url === "string" &&
          typeof (entry as SavedSiteEntry).goal === "string",
      )
      .sort((a, b) => b.addedAt - a.addedAt);
  } catch {
    return [];
  }
}

export function upsertSavedSite(entry: SavedSiteEntry): void {
  if (typeof window === "undefined") return;
  try {
    const existing = readSavedSites().filter(
      (item) => item.siteId !== entry.siteId,
    );
    const next = [entry, ...existing].slice(0, MAX_SAVED_SITES);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}
