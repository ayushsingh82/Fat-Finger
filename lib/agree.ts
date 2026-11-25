/** Relative difference in basis points. */
export function diffBps(a: number, b: number): number {
  const base = Math.max(Math.abs(a), Math.abs(b));
  if (base === 0) return 0;
  return (Math.abs(a - b) / base) * 10_000;
}

export function agree(a: number, b: number, tolBps: number): boolean {
  return diffBps(a, b) <= tolBps;
}

export function median(xs: number[]): number {
  if (xs.length === 0) throw new Error('median of empty list');
  const s = [...xs].sort((x, y) => x - y);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function mean(xs: number[]): number {
  return xs.reduce((p, c) => p + c, 0) / xs.length;
}
