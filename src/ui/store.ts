import { ALL_STATS, ALL_TYPES, DEFAULTS } from '../core/builder';
import type { Goal, ItemKind, Settings, Tier } from '../core/types';
import { TABLET_MODS } from '../data/tablets';
import { WAYSTONE_MODS } from '../data/waystones';

export type Saved = { name: string; settings: Settings };

export function load<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(`lootglint.${key}`) ?? '') as T;
  } catch {
    return fallback;
  }
}
export function save(key: string, value: unknown) {
  try {
    localStorage.setItem(`lootglint.${key}`, JSON.stringify(value));
  } catch {
    /* storage may be blocked */
  }
}

const pick = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.includes(v as T) ? (v as T) : fallback;
const num = (v: unknown, max: number, fallback: number) =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max ? v : fallback;

/** Settings can come from a link or from an older version, so every field is checked. */
export function clean(input: unknown): Settings {
  const s = (input && typeof input === 'object' ? input : {}) as Partial<Settings>;
  const tiers: Record<string, Tier> = {};
  for (const m of TABLET_MODS) {
    const v = s.tiers?.[m.id];
    if ((v === 'high' || v === 'check' || v === 'low') && v !== m.tier) tiers[m.id] = v;
  }
  return {
    goal: pick<Goal>(s.goal, ['sell', 'run', 'clean'], DEFAULTS.goal),
    kind: pick<ItemKind>(s.kind, ['tablet', 'waystone'], DEFAULTS.kind),
    types: Array.isArray(s.types) ? ALL_TYPES.filter((x) => s.types!.includes(x)) : DEFAULTS.types,
    tiers,
    minUses: num(s.minUses, 10, DEFAULTS.minUses),
    minTier: num(s.minTier, 16, DEFAULTS.minTier),
    stats: Object.fromEntries(
      ALL_STATS.map((k) => [k, num(s.stats?.[k], 300, DEFAULTS.stats[k])]),
    ) as Settings['stats'],
    avoid: Array.isArray(s.avoid) ? WAYSTONE_MODS.map((m) => m.id).filter((id) => s.avoid!.includes(id)) : [],
  };
}

export const toCode = (s: Settings) =>
  `s-${btoa(JSON.stringify(s)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
export function fromCode(hash: string): Settings | null {
  if (!hash.startsWith('#s-')) return null;
  try {
    return clean(JSON.parse(atob(hash.slice(3).replace(/-/g, '+').replace(/_/g, '/'))));
  } catch {
    return null;
  }
}
