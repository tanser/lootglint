import { TABLET_MODS, TABLET_TYPES } from '../data/tablets';
import { WAYSTONE_MODS, WAYSTONE_STATS } from '../data/waystones';
import { ALL_STATS, ALL_TYPES, tierOf } from './builder';
import { groupMatches, searchGroups } from './regex';
import type { Settings, TabletType, Tier } from './types';

export type Trait =
  | { kind: 'mod'; text: string; type?: TabletType | 'any'; tier?: Tier }
  | { kind: 'type' | 'rarity' | 'stat'; text: string }
  | { kind: 'uses' | 'tier' | 'waystone' | 'unidentified'; text: string };

/** One quoted part of a search and everything we know that it matches. */
export type Part = { code: string; negate: boolean; traits: Trait[] };

const fill = (text: string) => text.replace(/#/g, '25');

/**
 * Reads the search itself instead of the settings behind it, so a pattern that catches a
 * wrong mod shows up here too.
 */
export function explain(search: string, s: Settings): Part[] {
  const known: { trait: Trait; lines: string[] }[] =
    s.kind === 'tablet'
      ? [
          ...ALL_TYPES.map((id) => ({
            trait: { kind: 'type' as const, text: TABLET_TYPES[id].name },
            lines: [TABLET_TYPES[id].marker, `${TABLET_TYPES[id].name} Tablet`],
          })),
          ...['Normal', 'Magic', 'Rare', 'Unique'].map((r) => ({
            trait: { kind: 'rarity' as const, text: r },
            lines: [`Rarity: ${r}`],
          })),
          { trait: { kind: 'uses', text: String(s.minUses) }, lines: [`${s.minUses} uses remaining`] },
          ...TABLET_MODS.map((m) => ({
            trait: { kind: 'mod' as const, text: m.text[0]!, type: m.type, tier: tierOf(m, s.tiers) },
            lines: m.text.map(fill),
          })),
        ]
      : [
          { trait: { kind: 'waystone', text: '' }, lines: ['Item Class: Waystones'] },
          { trait: { kind: 'tier', text: String(s.minTier) }, lines: [`Waystone (Tier ${s.minTier})`] },
          ...ALL_STATS.filter((k) => s.stats[k] > 0).map((k) => ({
            trait: { kind: 'stat' as const, text: `${WAYSTONE_STATS[k].label} +${s.stats[k]}%` },
            lines: [`${WAYSTONE_STATS[k].label}: +${s.stats[k]}%`],
          })),
          ...WAYSTONE_MODS.map((m) => ({
            trait: { kind: 'mod' as const, text: m.text[0]! },
            lines: m.text.map(fill),
          })),
        ];
  known.push({ trait: { kind: 'unidentified', text: '' }, lines: ['Unidentified'] });

  return searchGroups(search).map(({ code, negate, pattern }) => {
    const hits = known.filter((k) => k.lines.some((l) => groupMatches(pattern, l))).map((k) => k.trait);
    // Every tablet of a type shows its name, so mods that repeat that name add nothing.
    const types = hits.filter((h) => h.kind === 'type');
    return { code, negate, traits: types.length && !negate ? types : hits };
  });
}
