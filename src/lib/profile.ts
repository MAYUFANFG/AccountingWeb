const KEY = "user:name";

export function getMyName(): string | null {
  if (typeof window === "undefined") return null;
  const v = localStorage.getItem(KEY);
  return v && v.trim() ? v : null;
}

export function setMyName(name: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, name.trim());
}
