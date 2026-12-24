import { TABLET_MODS, TABLET_TYPES } from '../data/tablets';
import { WAYSTONE_MODS, WAYSTONE_STATS } from '../data/waystones';
import { ALL_STATS, tierOf } from './builder';
import { bandOf, bestPair, modsOf } from './pairs';
import type { ItemKind, Mod, Settings, TabletType, WaystoneStat } from './types';

export type Item = {
  kind: ItemKind;
  name: string;
  rarity: string;
  unidentified: boolean;
  corrupted: boolean;
  type?: TabletType;
  uses?: number;
  tier?: number;
  stats: Partial<Record<WaystoneStat, number>>;
  mods: Mod[];
  avoid: string[];
  raw: string;
};

export type VerdictCode = 'sell' | 'check' | 'use' | 'low' | 'raw' | 'identify' | 'unique' | 'run' | 'avoid';
export type Verdict = { code: VerdictCode; reasons: { key: string; value?: string }[] };

const toPattern = (text: string) =>
  new RegExp(
    '^' +
      text
        .split('#')
        .map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
        .join('[+-]?[\\d.]+(?:\\([^)]*\\))?') +
      '$',
    'i',
  );

const tabletPatterns = TABLET_MODS.flatMap((mod) => mod.text.map((t) => ({ mod, re: toPattern(t) })));
const waystonePatterns = WAYSTONE_MODS.flatMap((mod) => mod.text.map((t) => ({ id: mod.id, re: toPattern(t) })));

/** Reads the text the game puts on the clipboard with Ctrl+C (English client). Returns null for other items. */
export function parseItem(input: string): Item | null {
  const raw = input.replace(/\r/g, '').trim();
  const lines = raw
    .split('\n')
    .map((l) => l.replace(/\s*\((implicit|enchant|desecrated|fractured|crafted|rune)\)$/i, '').trim());
  const rarity = lines.find((l) => /^Rarity: /i.test(l))?.slice(8) ?? '';
  const typeEntry = (Object.entries(TABLET_TYPES) as [TabletType, { name: string; marker: string }][]).find(([, t]) =>
    lines.some(
      (l) =>
        l.toLowerCase() === t.marker.toLowerCase() || new RegExp(`\\b${t.name} (precursor )?tablet\\b`, 'i').test(l),
    ),
  );
  const isWaystone = lines.some((l) => /waystone \(tier \d+\)|^waystone tier: /i.test(l));
  if (!rarity || (!typeEntry && !isWaystone)) return null;

  const rarityAt = lines.findIndex((l) => /^Rarity: /i.test(l));
  const item: Item = {
    kind: typeEntry ? 'tablet' : 'waystone',
    name: lines[rarityAt + 1] ?? '',
    rarity,
    unidentified: lines.some((l) => /^Unidentified/i.test(l)),
    corrupted: lines.some((l) => /^(Twice )?Corrupted$/i.test(l)),
    stats: {},
    mods: [],
    avoid: [],
    raw,
  };
  if (typeEntry) {
    item.type = typeEntry[0];
    const uses = raw.match(/(\d+) uses? remaining/i);
    if (uses) item.uses = Number(uses[1]);
    for (const { mod, re } of tabletPatterns)
      if (!item.mods.includes(mod) && lines.some((l) => re.test(l))) item.mods.push(mod);
  } else {
    item.tier = Number(raw.match(/tier:? ?(\d+)/i)?.[1]);
    for (const k of ALL_STATS) {
      const v = raw.match(new RegExp(`${WAYSTONE_STATS[k].label}: \\+?(\\d+)%`, 'i'));
      if (v) item.stats[k] = Number(v[1]);
    }
    for (const { id, re } of waystonePatterns)
      if (!item.avoid.includes(id) && lines.some((l) => re.test(l))) item.avoid.push(id);
  }
  return item;
}

export function judge(item: Item, s: Settings): Verdict {
  if (item.unidentified) return { code: 'identify', reasons: [] };
  if (/^unique$/i.test(item.rarity)) return { code: 'unique', reasons: [] };

  if (item.kind === 'waystone') {
    const bad = item.avoid.filter((id) => s.avoid.includes(id));
    if (bad.length)
      return {
        code: 'avoid',
        reasons: bad.map((id) => ({ key: 'avoided', value: WAYSTONE_MODS.find((m) => m.id === id)!.text[0]! })),
      };
    const wanted = ALL_STATS.filter((k) => s.stats[k] > 0);
    const met = wanted.filter((k) => (item.stats[k] ?? 0) >= s.stats[k]);
    const reasons = met.map((k) => ({ key: 'stat', value: `${WAYSTONE_STATS[k].label} +${item.stats[k]}%` }));
    if (wanted.length && met.length === wanted.length)
      return { code: (item.tier ?? 0) >= s.minTier ? 'run' : 'use', reasons };
    return { code: met.length ? 'use' : 'low', reasons };
  }

  if (/^normal$/i.test(item.rarity)) return { code: 'raw', reasons: [] };
  const byTier = (t: string) => item.mods.filter((m) => tierOf(m, s.tiers) === t);
  const high = byTier('high');
  const check = byTier('check');
  const pair = item.type && bestPair(item.type, item.mods, s);
  const reasons: Verdict['reasons'] = [
    ...(pair
      ? [
          {
            key: `pair-${bandOf(pair)}`,
            value: modsOf(pair)
              .map((m) => m.text[0]!)
              .join(' + '),
          },
        ]
      : []),
    ...high.map((m) => ({ key: 'high', value: m.text[0]! })),
    ...check.map((m) => ({ key: 'check', value: m.text[0]! })),
  ];
  if (item.uses !== undefined && item.uses <= 3) reasons.push({ key: 'uses', value: String(item.uses) });
  return { code: high.length || pair ? 'sell' : check.length >= 2 ? 'check' : check.length ? 'use' : 'low', reasons };
}
