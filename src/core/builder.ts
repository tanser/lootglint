import { TABLET_MODS, TABLET_NOISE, TABLET_TYPES } from '../data/tablets';
import { WAYSTONE_MODS, WAYSTONE_NOISE, WAYSTONE_STATS } from '../data/waystones';
import {
  anyOf,
  atLeast,
  buildIndex,
  type FragmentIndex,
  findFragments,
  longestThatFits,
  MAX_LENGTH,
  noneOf,
  splitToFit,
} from './regex';
import type { Mod, SearchString, Settings, TabletType, Tier, WaystoneStat } from './types';

const tabletIndex = buildIndex([...TABLET_MODS.flatMap((m) => m.text), ...TABLET_NOISE]);
const waystoneIndex = buildIndex([...WAYSTONE_MODS.flatMap((m) => m.text), ...WAYSTONE_NOISE]);

/** Remembers earlier answers, so moving a slider does not search the same mods again. */
const known = new Map<string, string[]>();
function fragments(index: FragmentIndex, texts: string[], min?: number): string[] {
  const key = JSON.stringify([index === tabletIndex, min, texts]);
  const found = known.get(key) ?? findFragments(index, texts, min);
  known.set(key, found);
  return found;
}

export const ALL_TYPES = Object.keys(TABLET_TYPES) as TabletType[];
export const ALL_STATS = Object.keys(WAYSTONE_STATS) as WaystoneStat[];

export const DEFAULTS: Settings = {
  goal: 'sell',
  kind: 'tablet',
  types: ALL_TYPES,
  tiers: {},
  minUses: 0,
  minTier: 15,
  stats: { itemRarity: 40, packSize: 20, rareMonsters: 30, dropChance: 0 },
  avoid: [],
};

export const tierOf = (mod: Mod, tiers: Settings['tiers']): Tier => tiers[mod.id] ?? mod.tier;

const make = (id: string, value: string): SearchString => ({ id, value, fits: value.length <= MAX_LENGTH });

type Pairing = { first: Mod[]; second: Mod[] };

/**
 * Tablets with two wanted mods of their own type, one of them a lead. Mods of different types never
 * share a tablet, so one search can hold every type. A search cannot count to two, so the leads are
 * split in two groups several times (by the bits of their number) until every two leads were apart once.
 */
function pairings(s: Settings): Pairing[] {
  const out: Pairing[] = [];
  for (const type of s.types) {
    const wanted = TABLET_MODS.filter((m) => m.type === type && tierOf(m, s.tiers) !== 'low');
    const leads = wanted.filter((m) => isLead(m, s));
    const others = wanted.filter((m) => !leads.includes(m));
    // Where one partner is known to sell, others count only if the player raised them.
    const partners = others.some((m) => m.pair) ? others.filter((m) => m.pair || s.tiers[m.id]) : others;
    for (let bit = 0; leads.length > 2 ** bit - 1; bit++) {
      const first = leads.filter((_, i) => !((i >> bit) & 1));
      const second = [...leads.filter((_, i) => (i >> bit) & 1), ...partners];
      if (!first.length || !second.length) continue;
      const group = out[bit] ?? { first: [], second: [] };
      out[bit] = group;
      group.first.push(...first);
      group.second.push(...second);
    }
  }
  return out.filter(Boolean);
}
const isLead = (m: Mod, s: Settings) => tierOf(m, s.tiers) === 'high' || !!m.lead;

function tabletSearches(s: Settings): SearchString[] {
  if (!s.types.length) return [];
  const mods = TABLET_MODS.filter((m) => m.type === 'any' || s.types.includes(m.type));
  const patterns = (min: number, ...tiers: Tier[]) => {
    const texts = mods.filter((m) => tiers.includes(tierOf(m, s.tiers))).flatMap((m) => m.text);
    return texts.length ? fragments(tabletIndex, texts, min) : [];
  };
  // Ruling out the few types that are left is shorter than naming most of them.
  const markers = (types: TabletType[]) =>
    fragments(
      tabletIndex,
      types.map((t) => TABLET_TYPES[t].marker),
    );
  const missing = ALL_TYPES.filter((t) => !s.types.includes(t));
  const typeFilter = !missing.length
    ? []
    : [missing.length < s.types.length ? noneOf(markers(missing)) : anyOf(markers(s.types))];
  const uses = s.minUses > 1 ? [`"${atLeast(s.minUses)} use"`] : [];
  const rest = [...typeFilter, ...uses];
  const wanted = (id: string, ...tiers: Tier[]) =>
    longestThatFits((min) => splitToFit(patterns(min, ...tiers), rest)).map((v) => make(id, v));

  if (s.goal === 'clean') {
    // Unidentified tablets show no mods, so they are kept out of the discard pile.
    const few = missing.length < s.types.length;
    return longestThatFits((min) => [
      [
        '"y: [mr]"',
        noneOf(['unid', ...(few && missing.length ? markers(missing) : []), ...patterns(min, 'high', 'check')]),
        ...(few ? [] : typeFilter),
      ].join(' '),
    ]).map((v) => make('clean', v));
  }
  if (s.goal === 'run') return wanted('run', 'high', 'check');
  const both = (id: string, { first, second }: Pairing, extra: string[]) =>
    first.length && second.length
      ? longestThatFits((min) => {
          const find = (list: Mod[]) =>
            fragments(
              tabletIndex,
              list.flatMap((m) => m.text),
              min,
            );
          return splitToFit(find(first), [anyOf(find(second)), ...extra]);
        }).map((v) => make(id, v))
      : [];
  const wantedNow = mods.filter((m) => tierOf(m, s.tiers) !== 'low');
  const boosts = wantedNow.filter((m) => m.boost);
  const pairs = [
    ...pairings(s).flatMap((p) => both('sell-pair', p, rest)),
    ...both('sell-boost', { first: wantedNow.filter((m) => m.type !== 'any' && isLead(m, s)), second: boosts }, rest),
    // Irradiated tablets have no mods of their own, so guides build them around waystones.
    ...(s.types.includes('irradiated')
      ? both('sell-irradiated', { first: wantedNow.filter((m) => m.id === 'any-waystones'), second: boosts }, [
          anyOf(markers(['irradiated'])),
          ...uses,
        ])
      : []),
  ];
  return [
    ...pairs,
    ...wanted('sell-high', 'high'),
    ...wanted('sell-check', 'check'),
    make('sell-normal', ['"y: norm"', ...rest].join(' ')),
  ];
}

function waystoneSearches(s: Settings): SearchString[] {
  const stats = ALL_STATS.filter((k) => s.stats[k] > 0).map((k) => WAYSTONE_STATS[k].find + atLeast(s.stats[k]));
  const tier = s.minTier > 1 ? [`"r ${atLeast(s.minTier)}\\)"`] : [];
  const avoidText = WAYSTONE_MODS.filter((m) => s.avoid.includes(m.id)).flatMap((m) => m.text);
  const avoid = avoidText.length
    ? [longestThatFits((min) => [noneOf(fragments(waystoneIndex, avoidText, min))])[0]!]
    : [];

  if (s.goal === 'clean')
    return stats.length ? [make('way-clean', ['"waystone"', noneOf(['unid', ...stats])].join(' '))] : [];
  if (s.goal === 'run') {
    const all = [...tier, ...stats.map((p) => `"${p}"`), ...avoid];
    return all.length ? [make('way-run', all.join(' '))] : [];
  }
  return stats.length ? splitToFit(stats, tier).map((v) => make('way-sell', v)) : [];
}

export const buildSearches = (s: Settings) => (s.kind === 'tablet' ? tabletSearches(s) : waystoneSearches(s));
