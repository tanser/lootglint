/** The in-game search box accepts 250 characters. */
export const MAX_LENGTH = 250;
const MIN_FRAGMENT = 6;
const MAX_FRAGMENT = 26;

export const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Index of every usable substring to the lines that contain it. Lines are stored between ^ and $,
 * because the search box checks an item line by line and accepts both anchors.
 */
export type FragmentIndex = { lines: string[]; map: Map<string, Set<number>> };

export function buildIndex(texts: string[]): FragmentIndex {
  const lines = [...new Set(texts.map((t) => `^${t.toLowerCase()}$`))];
  const map = new Map<string, Set<number>>();
  lines.forEach((line, i) => {
    // Rolled numbers differ per item, so a fragment never spans one.
    for (const part of line.split('#')) {
      for (let a = 0; a < part.length; a++) {
        for (let len = MIN_FRAGMENT; len <= MAX_FRAGMENT && a + len <= part.length; len++) {
          const f = part.slice(a, a + len);
          if (f[0] === ' ' || f[len - 1] === ' ' || f.includes('"')) continue;
          const hit = map.get(f);
          if (hit) hit.add(i);
          else map.set(f, new Set([i]));
        }
      }
    }
  });
  return { lines, map };
}

/**
 * Fallback for a line whose wording is part of a longer line: spans the rolled number and
 * accepts the fewest extra lines.
 */
function closestFragment(index: FragmentIndex, line: string, want: Set<number>): string {
  let best = line;
  let bestExtra = Infinity;
  for (let len = MIN_FRAGMENT; len <= line.length; len++) {
    for (let a = 0; a + len <= line.length; a++) {
      const f = line.slice(a, a + len);
      if (/^[ #]|[ #]$/.test(f)) continue;
      const extra = index.lines.filter((l, i) => !want.has(i) && l.includes(f)).length;
      if (extra < bestExtra) [best, bestExtra] = [f, extra];
    }
  }
  return best;
}

const anchored = (f: string) => f.startsWith('^') || f.endsWith('$');

const toRegex = (fragment: string) =>
  fragment.split('#').map(escapeRegex).join('\\d+').replace(/^\\\^/, '^').replace(/\\\$$/, '$');

/** Short patterns that together match every target line and, where the wording allows, no other line in the index. */
export function findFragments(index: FragmentIndex, targets: string[], minLength = MIN_FRAGMENT): string[] {
  const want = new Set(targets.map((t) => index.lines.indexOf(`^${t.toLowerCase()}$`)));
  if (want.has(-1)) throw new Error('Target text is not in the index');
  const usable: [string, number[]][] = [];
  for (const [f, hits] of index.map) {
    if (f.length < minLength) continue;
    const list = [...hits];
    if (list.every((i) => want.has(i))) usable.push([f, list]);
  }
  const left = new Set(want);
  const picked: string[] = [];
  while (left.size) {
    let best = '';
    let bestScore = 0;
    for (const [f, hits] of usable) {
      const gain = hits.filter((i) => left.has(i)).length;
      // Anchors are used only where they tell lines apart or save space.
      const score = gain / (escapeRegex(f).length + (anchored(f) ? 2 : 1));
      if (score > bestScore) [best, bestScore] = [f, score];
    }
    if (!best) best = closestFragment(index, index.lines[[...left][0]!]!, want);
    picked.push(toRegex(best));
    for (const i of [...left]) if (index.lines[i]!.includes(best)) left.delete(i);
  }
  return picked;
}

/** Pattern for whole numbers from n up to 999. */
export function atLeast(n: number): string {
  if (n <= 0) return '\\d+';
  const s = String(n);
  const parts: string[] = [];
  for (let i = s.length - 1; i >= 0; i--) {
    const last = i === s.length - 1;
    const d = Number(s[i]) + (last ? 0 : 1);
    if (d > 9) continue;
    const range = d === 0 ? '\\d' : d === 9 ? '9' : `[${d}-9]`;
    parts.push(s.slice(0, i) + range + '\\d'.repeat(s.length - 1 - i));
  }
  for (let len = s.length + 1; len <= 3; len++) parts.push('\\d'.repeat(len));
  return parts.length === 1 ? parts[0]! : `(${parts.join('|')})`;
}

export const anyOf = (parts: string[]) => `"${parts.join('|')}"`;
export const noneOf = (parts: string[]) => `"!${parts.join('|')}"`;

/**
 * Longer fragments are less likely to hit text we do not know, such as random item names.
 * This starts long and shortens the fragments only until the search fits the box.
 */
export function longestThatFits(build: (minLength: number) => string[]): string[] {
  let first: string[] | null = null;
  for (let min = 10; min >= MIN_FRAGMENT; min--) {
    const out = build(min);
    if (out.length <= 1 && out.every((s) => s.length <= MAX_LENGTH)) return out;
    first = out;
  }
  return first!;
}

/** Splits alternatives over as many strings as needed; `rest` is repeated in each one. */
export function splitToFit(parts: string[], rest: string[] = []): string[] {
  const tail = rest.map((r) => ` ${r}`).join('');
  const out: string[] = [];
  let group: string[] = [];
  for (const p of parts) {
    if (group.length && anyOf([...group, p]).length + tail.length > MAX_LENGTH) {
      out.push(anyOf(group) + tail);
      group = [];
    }
    group.push(p);
  }
  if (group.length) out.push(anyOf(group) + tail);
  return out;
}

/** The quoted groups of a search. */
export const searchGroups = (search: string) =>
  [...search.matchAll(/"(!?)([^"]*)"/g)].map((m) => ({ code: m[0], negate: m[1] === '!', pattern: m[2]! }));

export const groupMatches = (pattern: string, text: string) => new RegExp(pattern, 'im').test(text);

/**
 * Our model of the in-game search: quoted groups must all match, "!" negates its whole group,
 * letter case is ignored, "." stays on one line, and ^ and $ are the ends of a line.
 */
export function searchMatches(search: string, itemText: string): boolean {
  return searchGroups(search).every((g) => groupMatches(g.pattern, itemText) !== g.negate);
}
