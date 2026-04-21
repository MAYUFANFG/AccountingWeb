const PALETTE = [
  "#ef4444", "#f97316", "#eab308", "#84cc16", "#22c55e",
  "#14b8a6", "#06b6d4", "#3b82f6", "#8b5cf6", "#ec4899",
];

export function pickColor(index: number): string {
  return PALETTE[index % PALETTE.length];
}
