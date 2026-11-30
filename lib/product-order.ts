/** Admin-chosen product order. `data.sortOrder` (0,1,2...) wins; products without it keep their old (id) order after the arranged ones. */
export function orderOf(data: any): number {
  const n = Number(data?.sortOrder);
  return Number.isFinite(n) ? n : Number.MAX_SAFE_INTEGER;
}

/** Stable sort of catalogue rows ({data}) by the arranged order. */
export function sortRows<T extends { data?: any }>(rows: T[]): T[] {
  return rows.map((r, i) => ({ r, i })).sort((a, b) => orderOf(a.r.data) - orderOf(b.r.data) || a.i - b.i).map((x) => x.r);
}
