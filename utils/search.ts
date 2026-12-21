/** Subsequence match, scored: contiguous runs and word starts rank higher. Returns -1 on no match. */
export function score(query: string, text: string): number {
  const q = query.toLowerCase().trim();
  if (!q) return 0;
  const t = text.toLowerCase();
  const direct = t.indexOf(q);
  if (direct !== -1) return 1000 - direct + (direct === 0 || /\W/.test(t[direct - 1] ?? ' ') ? 200 : 0);
  let s = 0, ti = 0, run = 0;
  for (const ch of q) {
    if (ch === ' ') continue;
    const found = t.indexOf(ch, ti);
    if (found === -1) return -1;
    run = found === ti ? run + 1 : 0;
    s += 10 + run * 5 + (found === 0 || /\W/.test(t[found - 1] ?? ' ') ? 15 : 0) - Math.min(found - ti, 10);
    ti = found + 1;
  }
  return s;
}

export function rank<T>(items: T[], query: string, text: (item: T) => string, limit = 8): T[] {
  if (!query.trim()) return items.slice(0, limit);
  return items
    .map((item) => ({ item, s: score(query, text(item)) }))
    .filter((r) => r.s >= 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((r) => r.item);
}
