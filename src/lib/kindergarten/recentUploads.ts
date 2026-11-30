const KEY = "kg-recent-uploads";
const MAX = 12;

export interface RecentUpload {
  url: string;
  name: string;
}

export function readRecentUploads(): RecentUpload[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((u): u is RecentUpload => !!u && typeof u.url === "string" && typeof u.name === "string")
      .slice(0, MAX);
  } catch {
    return [];
  }
}

export function rememberUpload(u: RecentUpload): void {
  try {
    const next = [u, ...readRecentUploads().filter((x) => x.url !== u.url)].slice(0, MAX);
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // storage unavailable: recents are a convenience only
  }
}
