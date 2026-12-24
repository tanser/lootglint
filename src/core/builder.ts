import { TABLET_MODS, TABLET_NOISE, TABLET_TYPES } from '../data/tablets';
import { WAYSTONE_MODS, WAYSTONE_NOISE, WAYSTONE_STATS } from '../data/waystones';
import { anyOf, atLeast, buildIndex, findFragments, longestThatFits, MAX_LENGTH, noneOf, splitToFit } from './regex';
import type { Mod, SearchString, Settings, TabletType, Tier, WaystoneStat } from './types';

const tabletIndex = buildIndex([...TABLET_MODS.flatMap((m) => m.text), ...TABLET_NOISE]);
const waystoneIndex = buildIndex([...WAYSTONE_MODS.flatMap((m) => m.text), ...WAYSTONE_NOISE]);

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

/**
 * Tablets with a priority mod and a second wanted mod of their own type. Mods of different types
 * never share a tablet, so one search can hold the pairs of every type. The rounds cover types with
 * several priority mods: round i pairs the i-th one with the later ones and the supporting mods.
 */
function pairRounds(s: Settings): { first: string[]; second: string[] }[] {
  const types = s.types.map((type) => {
    const mods = TABLET_MODS.filter((m) => m.type === type);
    const check = mods.filter((m) => tierOf(m, s.tiers) === 'check');
    // Where a pair is known to sell, other supporting mods count only if the player raised them.
    const known = check.some((m) => m.pair);
    return {
      high: mods.filter((m) => tierOf(m, s.tiers) === 'high'),
      partners: known ? check.filter((m) => m.pair || s.tiers[m.id]) : check,
    };
  });
  const rounds = Math.max(0, ...types.map((x) => x.high.length));
  return Array.from({ length: rounds }, (_, i) => {
    const pairs = types
      .map((x) => ({ first: x.high[i], second: [...x.high.slice(i + 1), ...x.partners] }))
      .filter((x) => x.first && x.second.length);
    return {
      first: pairs.flatMap((x) => x.first!.text),
      second: pairs.flatMap((x) => x.second.flatMap((m) => m.text)),
    };
  }).filter((x) => x.first.length);
}

function tabletSearches(s: Settings): SearchString[] {
  if (!s.types.length) return [];
  const mods = TABLET_MODS.filter((m) => m.type === 'any' || s.types.includes(m.type));
  const patterns = (min: number, ...tiers: Tier[]) => {
    const texts = mods.filter((m) => tiers.includes(tierOf(m, s.tiers))).flatMap((m) => m.text);
    return texts.length ? findFragments(tabletIndex, texts, min) : [];
  };
  const typeFilter =
    s.types.length < ALL_TYPES.length
      ? [
          anyOf(
            findFragments(
              tabletIndex,
              s.types.map((t) => TABLET_TYPES[t].marker),
            ),
          ),
        ]
      : [];
  const rest = [...typeFilter, ...(s.minUses > 1 ? [`"${atLeast(s.minUses)} use"`] : [])];
  const wanted = (id: string, ...tiers: Tier[]) =>
    longestThatFits((min) => splitToFit(patterns(min, ...tiers), rest)).map((v) => make(id, v));

  if (s.goal === 'clean') {
    // Unidentified tablets show no mods, so they are kept out of the discard pile.
    return longestThatFits((min) => [
      ['"y: [mr]"', noneOf(['unid', ...patterns(min, 'high', 'check')]), ...typeFilter].join(' '),
    ]).map((v) => make('clean', v));
  }
  if (s.goal === 'run') return wanted('run', 'high', 'check');
  const pairs = pairRounds(s).flatMap(({ first, second }) =>
    longestThatFits((min) =>
      splitToFit(findFragments(tabletIndex, first, min), [anyOf(findFragments(tabletIndex, second, min)), ...rest]),
    ).map((v) => make('sell-pair', v)),
  );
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
    ? [longestThatFits((min) => [noneOf(findFragments(waystoneIndex, avoidText, min))])[0]!]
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
