import { PAIRS } from '../data/pairs';
import { TABLET_MODS } from '../data/tablets';
import type { Mod, Pair, Settings, TabletType } from './types';

export type Band = 'top' | 'good' | 'small';
export const bandOf = (p: Pair): Band => (p.ask >= 6 ? 'top' : p.ask >= 2 ? 'good' : 'small');

const BY_ID = new Map(TABLET_MODS.map((m) => [m.id, m]));
const mod = (id: string): Mod => {
  const found = BY_ID.get(id);
  if (!found) throw new Error(`Unknown mod ${id}`);
  return found;
};
export const modsOf = (p: Pair) => p.mods.map(mod) as [Mod, Mod];

/** Pairs of the chosen types. A mod the player set to Ignore takes its pairs along. */
export const activePairs = (s: Settings): Pair[] =>
  PAIRS.filter((p) => s.types.includes(p.type) && modsOf(p).every((m) => (s.tiers[m.id] ?? m.tier) !== 'low'));

/** Neither mod names the type, so the search has to. */
const needsType = (p: Pair) => modsOf(p).every((m) => m.type === 'any');

export type PairGroup = { band: Band; first: Mod[]; second: Mod[]; type?: TabletType };

/**
 * Merges pairs into as few searches as possible. A search asks for one mod of each group, so two pairs
 * may share one only if every mix of their mods is impossible on one tablet or is itself a pair at least
 * as good.
 */
export function pairGroups(s: Settings): PairGroup[] {
  const pairs = activePairs(s);
  const groups: PairGroup[] = [];
  for (const p of pairs) {
    const band = bandOf(p);
    const [a, b] = modsOf(p);
    if (needsType(p)) {
      groups.push({ band, first: [a], second: [b], type: p.type });
      continue;
    }
    const fine = (x: Mod, y: Mod) =>
      x !== y &&
      ((x.type !== 'any' && y.type !== 'any' && x.type !== y.type) ||
        pairs.some((q) => !needsType(q) && q.ask >= p.ask && q.mods.includes(x.id) && q.mods.includes(y.id)));
    const joined = groups.some((g) => {
      if (g.band !== band || g.type) return false;
      for (const [x, y] of [
        [a, b],
        [b, a],
      ] as const) {
        const first = [...new Set([...g.first, x])];
        const second = [...new Set([...g.second, y])];
        if (!first.every((i) => second.every((j) => fine(i, j)))) continue;
        g.first = first;
        g.second = second;
        return true;
      }
      return false;
    });
    if (!joined) groups.push({ band, first: [a], second: [b] });
  }
  const order: Band[] = ['top', 'good', 'small'];
  return groups.sort((x, y) => order.indexOf(x.band) - order.indexOf(y.band));
}

/** The best pair on one tablet. */
export const bestPair = (type: TabletType, mods: Mod[], s: Settings): Pair | undefined =>
  activePairs({ ...s, types: [type] }).find((p) => modsOf(p).every((m) => mods.includes(m)));
