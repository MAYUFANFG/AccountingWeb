import { RecentLedger } from "@/types";

const KEY = "ledgers:recent";
const MAX = 10;

export function loadRecentLedgers(): RecentLedger[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RecentLedger[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((r) => r && typeof r.id === "string" && typeof r.name === "string")
      .sort((a, b) => (b.lastVisited ?? 0) - (a.lastVisited ?? 0));
  } catch {
    return [];
  }
}

export function rememberLedger(id: string, name: string) {
  if (typeof window === "undefined") return;
  const existing = loadRecentLedgers();
  const next: RecentLedger[] = [
    { id, name, lastVisited: Date.now() },
    ...existing.filter((r) => r.id !== id),
  ].slice(0, MAX);
  localStorage.setItem(KEY, JSON.stringify(next));
}

export function forgetLedger(id: string) {
  if (typeof window === "undefined") return;
  const next = loadRecentLedgers().filter((r) => r.id !== id);
  localStorage.setItem(KEY, JSON.stringify(next));
}
