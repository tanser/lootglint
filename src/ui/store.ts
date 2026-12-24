import { ALL_STATS, ALL_TYPES, DEFAULTS } from '../core/builder';
import { NEW_RUN, newContract } from '../core/craft';
import type { Contract, Run, Stage } from '../core/craftTypes';
import type { Goal, ItemKind, Settings, Tier } from '../core/types';
import { CRAFT_ITEM_IDS, CRAFT_METHOD_IDS, CRAFT_METHODS } from '../data/contracts';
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

const text = (v: unknown, max = 200) => (typeof v === 'string' ? v.slice(0, max) : '');
const share = (v: unknown, min: number, max: number, fallback: number) =>
  typeof v === 'number' && v >= min && v <= max ? v : fallback;
const money = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** A stored contract that does not add up would corrupt the bankroll, so it is left out. */
function cleanContract(input: unknown): Contract | null {
  const c = (input && typeof input === 'object' ? input : {}) as Partial<Contract>;
  const stages: Stage[] = ['price', 'buy', 'craft', 'sell', 'done'];
  if (
    typeof c.id !== 'string' ||
    !CRAFT_ITEM_IDS.includes(c.item!) ||
    !CRAFT_METHOD_IDS.includes(c.method!) ||
    !stages.includes(c.stage!)
  )
    return null;
  const { paid, materials, expected, askHit, askMiss } = c.bought ?? {};
  const bought =
    money(paid) && money(materials) && money(expected) && money(askHit) && money(askMiss)
      ? { paid, materials, expected, askHit, askMiss }
      : undefined;
  const outcome = pick<Contract['outcome']>(c.outcome, ['hit', 'miss', ''], '');
  if (stages.indexOf(c.stage!) >= 2 && !bought) return null;
  if (stages.indexOf(c.stage!) >= 3 && !outcome) return null;
  if (c.stage === 'done' && !money(c.earned)) return null;
  return {
    ...newContract(c.id, c.item!, c.method!),
    stage: c.stage!,
    hitPrices: text(c.hitPrices),
    missPrices: text(c.missPrices),
    materials: text(c.materials),
    chance: CRAFT_METHODS[c.method!].known ? CRAFT_METHODS[c.method!].chance : share(c.chance, 5, 90, 30),
    price: text(c.price),
    before: text(c.before, 4000),
    after: text(c.after, 4000),
    outcome,
    soldFor: text(c.soldFor),
    ...(bought && c.stage !== 'price' && c.stage !== 'buy' && { bought }),
    ...(c.stage === 'done' && { earned: c.earned }),
  };
}

/** Returns null when nothing usable is stored. */
export function cleanRun(input: unknown): Run | null {
  const r = input as Partial<Run> | null;
  if (!r || typeof r !== 'object' || !Array.isArray(r.contracts)) return null;
  const start = share(r.start, 0.01, 1e6, NEW_RUN.start);
  const goal = share(r.goal, 0.01, 1e7, NEW_RUN.goal);
  const contracts = r.contracts.map(cleanContract).filter((c) => c !== null);
  return {
    start,
    goal: goal > start ? goal : start * 2.5,
    stake: share(r.stake, 5, 50, NEW_RUN.stake),
    haircut: share(r.haircut, 60, 100, NEW_RUN.haircut),
    sample: r.sample === true,
    open: contracts.some((c) => c.id === r.open && c.stage !== 'done') ? r.open! : null,
    contracts,
  };
}
