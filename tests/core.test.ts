import { describe, expect, it } from 'vitest';
import { ALL_TYPES, buildSearches, DEFAULTS } from '../src/core/builder';
import { explain } from '../src/core/explain';
import { judge, parseItem } from '../src/core/item';
import { bandOf, bestPair } from '../src/core/pairs';
import { atLeast, buildIndex, findFragments, MAX_LENGTH, searchMatches, splitToFit } from '../src/core/regex';
import type { Settings, TabletType } from '../src/core/types';
import { SAMPLE_TABLETS, SAMPLE_WAYSTONES } from '../src/data/samples';
import { TABLET_MODS, TABLET_TYPES } from '../src/data/tablets';
import { WAYSTONE_MODS } from '../src/data/waystones';

const set = (p: Partial<Settings>): Settings => ({ ...DEFAULTS, ...p });
const fill = (t: string) => t.replace('#', '25').replace('#', '3');

describe('atLeast', () => {
  it('matches exactly the numbers from n up', () => {
    for (let n = 1; n <= 300; n++) {
      const re = new RegExp(`^${atLeast(n)}$`);
      for (let v = 0; v <= 999; v++) if (re.test(String(v)) !== v >= n) throw new Error(`n=${n} v=${v} ${atLeast(n)}`);
    }
  });
  it('is not fooled inside a longer number', () => {
    for (let n = 1; n <= 150; n++)
      for (let v = 0; v <= 400; v++) {
        expect(searchMatches(`"rarity: \\+${atLeast(n)}%"`, `Item Rarity: +${v}%`) || v < n).toBe(true);
        if (v < n && searchMatches(`"rarity: \\+${atLeast(n)}%"`, `Item Rarity: +${v}%`)) throw new Error(`${n} ${v}`);
      }
  });
});

describe('fragments', () => {
  it('never hits a line that was not asked for', () => {
    const idx = buildIndex(TABLET_MODS.flatMap((m) => m.text));
    for (const m of TABLET_MODS) {
      const re = new RegExp(findFragments(idx, m.text).join('|'), 'i');
      for (const o of TABLET_MODS)
        for (const t of o.text) {
          expect([m.id, t, re.test(fill(t))]).toEqual([m.id, t, o === m]);
        }
    }
  });
  it('splits long searches at the limit', () => {
    const parts = Array.from({ length: 60 }, (_, i) => `fragment${i}`);
    const out = splitToFit(parts, ['"x"']);
    expect(out.length).toBeGreaterThan(1);
    expect(out.every((s) => s.length <= MAX_LENGTH)).toBe(true);
    expect(out.join('').match(/fragment\d+/g)).toEqual(parts);
  });
});

describe('tablet searches', () => {
  it('fit the search box for every goal and every type choice', () => {
    const choices = [ALL_TYPES, ...ALL_TYPES.map((t) => [t]), ALL_TYPES.slice(0, 7), ALL_TYPES.slice(3)];
    for (const goal of ['sell', 'run', 'clean'] as const)
      for (const types of choices)
        for (const minUses of [0, 5]) {
          for (const s of buildSearches(set({ goal, types, minUses })))
            expect([goal, types.length, s.value.length <= MAX_LENGTH]).toEqual([goal, types.length, true]);
        }
  });
  it('agree with the verdict on every sample', () => {
    const high = buildSearches(set({})).filter((s) => s.id !== 'sell-normal');
    const clean = buildSearches(set({ goal: 'clean' }))[0]!;
    for (const raw of SAMPLE_TABLETS) {
      const code = judge(parseItem(raw)!, DEFAULTS).code;
      expect([raw, high.some((s) => searchMatches(s.value, raw))]).toEqual([raw, code === 'sell']);
      expect([raw, searchMatches(clean.value, raw)]).toEqual([raw, code === 'low']);
    }
  });
  it('puts the known Expedition pair first', () => {
    const s = set({ types: ['expedition'] });
    const pair = buildSearches(s)[0]!;
    expect(pair.id).toBe('sell-top');
    const remnant = 'Expeditions have 60% Surpassing chance to contain an additional Verisium Remnant';
    const runic = 'Verisium Remnants have 35% chance to add an additional Runic Modifier in Map';
    const rares = '30% increased number of Rare Expedition Monsters in Map';
    // The search the maintainer uses in the game has to agree with ours.
    const byHand = '"(xped)" "ant$" "^ve"';
    for (const [mods, hit] of [
      [[remnant, runic], true],
      [[runic, remnant], true],
      [[remnant], false],
      [[runic], false],
      [[remnant, rares], false],
      [[remnant, 'Monsters from Verisium Remnants drop 20% increased Verisium'], false],
    ] as const) {
      const item = `Rarity: Rare\nSample Relic\nExpedition Tablet\nAdds a Kalguuran Expedition to a Map\n${mods.join('\n')}`;
      expect([mods, searchMatches(pair.value, item), searchMatches(byHand, item)]).toEqual([mods, hit, hit]);
    }
    const mods = (search: string) =>
      explain(search, s).map((p) => p.traits.map((x) => (x.kind === 'mod' ? x.text.slice(0, 12) : x.kind)));
    expect(mods(byHand)).toEqual([['type'], ['Expeditions '], ['Verisium Rem']]);
    expect(mods(pair.value)).toEqual([['Expeditions '], ['Map has # ad', 'Verisium Rem']]);
  });
  it('lights up exactly the known pairs, whatever types are chosen', () => {
    for (const types of [ALL_TYPES, ALL_TYPES.slice(0, 7), ...ALL_TYPES.map((t) => [t])]) {
      const cfg = set({ types });
      const searches = buildSearches(cfg);
      for (const type of types) {
        const possible = TABLET_MODS.filter((m) => m.type === type || m.type === 'any');
        for (const a of possible)
          for (const b of possible) {
            const pair = bestPair(type, [a, b], cfg);
            const text = `Rarity: Rare\n${TABLET_TYPES[type].marker}\n${fill(a.text[0]!)}\n${fill(b.text[0]!)}`;
            const lit = searches.find((x) => /^sell-(top|good|small)$/.test(x.id) && searchMatches(x.value, text))?.id;
            const want = pair && `sell-${bandOf(pair)}`;
            if (lit !== want) throw new Error(`${types} | ${type}: ${a.id} + ${b.id} is ${lit}, not ${want}`);
          }
      }
    }
  });
  it('agrees with listings read on the trade site', () => {
    // Mods and lowest asking price seen on 2026-12-24 and 25, 10 uses left.
    const remnant = 'Expeditions have +34% Surpassing chance to contain an additional Verisium Remnant';
    const random = 'Map has 1 additional random Modifier';
    const reroll = 'Ritual Altars in Map allow rerolling Favours an additional time';
    const listings: [TabletType, string, ...string[]][] = [
      ['expedition', 'sell-top', remnant, '16% increased Experience gain in Map', random],
      [
        'expedition',
        'sell-top',
        'Verisium Remnants have +32% chance to add an additional Runic Modifier in Map',
        remnant,
      ],
      ['expedition', 'sell-good', remnant, 'Map has 30% increased number of Rare Monsters'],
      ['expedition', 'sell-high', remnant, '26% increased Gold found in Map'],
      ['expedition', 'none', 'Monsters from Verisium Remnants drop 23% increased Verisium', random],
      ['expedition', 'none', 'Verisium Remnants have +28% chance to add an additional Runic Modifier in Map'],
      ['ritual', 'sell-top', reroll, 'Monsters Sacrificed at Ritual Altars in Map grant 28% increased Tribute'],
      ['ritual', 'sell-high', reroll, 'Monsters have 13% increased Effectiveness'],
      [
        'ritual',
        'none',
        'Ritual Favours in Map have 48% increased chance to be Omens',
        'Monsters have 10% increased Effectiveness',
      ],
      ['breach', 'sell-top', 'Unstable Breaches in Map spawn 2 additional Rare Monsters when Stabilised', random],
      ['breach', 'sell-good', 'Unstable Breaches in Map spawn an additional Rare Monster when Stabilised', random],
      [
        'breach',
        'none',
        'Unstable Breaches in Map spawn an additional Rare Monster when Stabilised',
        '29% increased Gold found in Map',
      ],
      ['abyss', 'sell-top', 'Abysses in Map have 11% increased chance to lead to an Abyssal Depths', random],
      [
        'abyss',
        'none',
        'Map has 25% chance to contain four additional Abysses',
        'Map has 19% increased Monster Rarity',
      ],
      [
        'temple',
        'sell-good',
        'Unique Monsters have 1 additional Rare Modifier',
        '11% chance to add a Vaal Beacon Unique Monster to the Map',
      ],
      ['overseer', 'none', 'Map Bosses grant 55% increased Experience', random],
      ['irradiated', 'sell-good', '34% increased Quantity of Waystones found in Map', random],
      [
        'irradiated',
        'none',
        '35% increased Quantity of Waystones found in Map',
        'Monsters have 14% increased Effectiveness',
      ],
    ];
    const searches = buildSearches(set({}));
    for (const [type, want, ...mods] of listings) {
      const { name, marker } = TABLET_TYPES[type];
      const raw = `Rarity: Rare\nVoid Edict\n${name} Tablet\n${marker}\n10 uses remaining\n${mods.join('\n')}`;
      expect([type, mods, searches.find((x) => searchMatches(x.value, raw))?.id ?? 'none']).toEqual([type, mods, want]);
      expect([mods, judge(parseItem(raw)!, DEFAULTS).code === 'sell']).toEqual([mods, want !== 'none']);
    }
  });
  it('drops a pair when one of its mods is ignored', () => {
    const s = buildSearches(set({ types: ['abyss'], tiers: { 'any-random-mod': 'low' } }));
    expect(s.map((x) => x.id)).toEqual(['sell-normal']);
  });
  it('explains exactly the mods that were asked for', () => {
    for (const goal of ['run', 'clean'] as const) {
      const s = set({ goal });
      const shown = buildSearches(s)
        .flatMap((x) => explain(x.value, s))
        .flatMap((p) => p.traits.flatMap((x) => (x.kind === 'mod' ? [x.text] : [])));
      expect(shown.sort()).toEqual(
        TABLET_MODS.filter((m) => m.tier !== 'low')
          .map((m) => m.text[0]!)
          .sort(),
      );
    }
  });
  it('never discards unidentified, normal or unique tablets', () => {
    const clean = buildSearches(set({ goal: 'clean' }))[0]!.value;
    for (const t of [
      'Rarity: Magic\nBreach Tablet\nUnidentified',
      'Rarity: Normal\nBreach Tablet',
      'Rarity: Unique\nWraeclast Besieged\nBreach Tablet',
    ])
      expect(searchMatches(clean, t)).toBe(false);
  });
  it('filters by uses left', () => {
    const s = buildSearches(set({ minUses: 5 })).find((x) => x.id === 'sell-normal')!.value;
    for (const u of [1, 2, 4, 5, 9, 10, 12])
      expect([u, searchMatches(s, `Rarity: Normal\n${u} use${u > 1 ? 's' : ''} remaining`)]).toEqual([u, u >= 5]);
  });
});

describe('waystone searches', () => {
  it('match what was asked for', () => {
    const cfg = set({ kind: 'waystone', goal: 'run', avoid: ['enfeeble', 'flask'] });
    const run = buildSearches(cfg)[0]!;
    expect(run.fits).toBe(true);
    for (const raw of SAMPLE_WAYSTONES)
      expect([raw, searchMatches(run.value, raw)]).toEqual([raw, judge(parseItem(raw)!, cfg).code === 'run']);
  });
  it('explain every condition', () => {
    const cfg = set({ kind: 'waystone', goal: 'run', avoid: ['enfeeble'] });
    const parts = explain(buildSearches(cfg)[0]!.value, cfg);
    expect(parts.map((p) => [p.negate, p.traits.map((x) => x.kind)])).toEqual([
      [false, ['tier']],
      [false, ['stat']],
      [false, ['stat']],
      [false, ['stat']],
      [true, ['mod']],
    ]);
  });
  it('avoid each mod without catching the others', () => {
    for (const m of WAYSTONE_MODS) {
      const s = buildSearches(
        set({
          kind: 'waystone',
          goal: 'run',
          minTier: 1,
          stats: { itemRarity: 0, packSize: 0, rareMonsters: 0, dropChance: 0 },
          avoid: [m.id],
        }),
      )[0]!.value;
      for (const o of WAYSTONE_MODS)
        for (const t of o.text) expect([m.id, t, searchMatches(s, fill(t))]).toEqual([m.id, t, o !== m]);
    }
  });
});

describe('item reader', () => {
  it('reads tablets', () => {
    const i = parseItem(SAMPLE_TABLETS[0]!)!;
    expect(i).toMatchObject({ kind: 'tablet', type: 'ritual', rarity: 'Rare', uses: 10 });
    expect(i.mods.map((m) => m.id)).toEqual(['any-gold', 'ritual-rerolls', 'ritual-omens']);
  });
  it('recognises every known mod line', () => {
    for (const m of TABLET_MODS)
      for (const t of m.text)
        expect(parseItem(`Rarity: Rare\nX\nRitual Tablet\n${fill(t)}`)!.mods.map((x) => x.id)).toEqual([m.id]);
  });
  it('reads waystones', () =>
    expect(parseItem(SAMPLE_WAYSTONES[4]!)).toMatchObject({
      kind: 'waystone',
      tier: 16,
      stats: { itemRarity: 105, packSize: 48 },
      avoid: ['enfeeble', 'penetration'],
    }));
  it('turns down anything else', () => expect(parseItem('Item Class: Rings\nRarity: Rare\nX\nRuby Ring')).toBeNull());
});
