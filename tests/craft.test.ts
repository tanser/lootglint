import { describe, expect, it } from 'vitest';
import * as craft from '../src/core/craft';
import type { Contract, Run } from '../src/core/craftTypes';
import { type TradeQuery, tradeLink, tradeQuery } from '../src/core/trade';
import { CRAFT_ITEM_IDS, CRAFT_METHOD_IDS, LEAGUE } from '../src/data/contracts';
import { sampleItem, sampleRun } from '../src/data/sampleRun';
import en from '../src/i18n/en.json';
import { cleanRun } from '../src/ui/store';

const PRICED: Partial<Contract> = { hitPrices: '10 12 14', missPrices: '1', materials: '1', chance: 35, price: '2' };
const withContract = (patch: Partial<Contract> = {}, run: Run = craft.NEW_RUN) =>
  craft.edit(craft.start(run, 'a', 'boots', 'fill'), 'a', { ...PRICED, ...patch });
const first = (r: Run) => r.contracts[0]!;
const deal = (r: Run) => craft.evaluate(first(r), r).deal!;

describe('prices', () => {
  it('reads dots, commas and stray separators', () => {
    expect(craft.priceList(' 6 6,5  7.25; 8, 9')).toEqual([6, 6.5, 7.25, 8, 9]);
    expect(craft.priceList('')).toEqual([]);
    for (const bad of ['6 x 7', '1.2.3', '-4', '1e5', '6,5,7']) expect(craft.priceList(bad)).toBeNull();
  });
  it('is not moved by one bait listing', () => {
    expect(craft.median([0.1, 6, 6.5, 7])).toBe(6.25);
    expect(craft.median([7, 0.1, 6])).toBe(6);
  });
});

describe('the deal', () => {
  it('shows nothing until real prices are entered', () => {
    const run = craft.start(craft.NEW_RUN, 'a', 'ring', 'rescue');
    expect(craft.evaluate(first(run), run)).toEqual({ missing: ['hitPrices', 'missPrices', 'materials'], deal: null });
    expect(craft.evaluate(first(withContract({ hitPrices: '10 12' })), run).missing).toEqual(['hitPrices']);
    expect(craft.evaluate(first(withContract({ missPrices: 'cheap' })), run).missing).toEqual(['unreadable']);
  });
  it('matches a deal worked out by hand', () => {
    // 80% of 12 is 9.6 and 80% of 1 is 0.8. 0.35 x 9.6 + 0.65 x 0.8 = 3.88, minus 1 for materials.
    const d = deal(withContract());
    expect(d.breakEven).toBeCloseTo(2.88);
    expect(d.expected).toBeCloseTo(0.88);
    expect(d.cap).toBeCloseTo(2); // 15% of 20 div, minus materials
    expect(d.overLimit).toBe(false);
    expect(deal(withContract({ price: '2.1' })).overLimit).toBe(true);
    expect(craft.halfChance(d).expected).toBeCloseTo(0.175 * 9.6 + 0.825 * 0.8 - 3);
  });
  it('has no good price when the materials alone pass the limit', () => {
    const run = withContract({ materials: '4', price: '', hitPrices: '30 30 30' });
    expect(deal(run).cap).toBeLessThan(0);
    const enough = { ...run, start: deal(run).needs + 0.01 };
    expect(deal(enough).cap).toBeGreaterThan(0);
  });
  it('gives chances that add up and agree with the average', () => {
    const d = deal(withContract());
    const { results, ahead, badRun } = craft.spread(d);
    expect(results.reduce((a, r) => a + r.chance, 0)).toBeCloseTo(1);
    expect(results.reduce((a, r) => a + r.chance * r.profit, 0)).toBeCloseTo(10 * d.expected);
    expect(ahead).toBeCloseTo(results.filter((r) => r.profit > 0).reduce((a, r) => a + r.chance, 0));
    expect(results.filter((r) => r.profit <= badRun).reduce((a, r) => a + r.chance, 0)).toBeGreaterThanOrEqual(0.1);
  });
});

describe('a contract', () => {
  const bought = () => craft.buy(withContract({ stage: 'buy' }), 'a');
  it('moves the money at each step', () => {
    let run = bought();
    expect(craft.bankroll(run)).toMatchObject({ free: 18, locked: 2, total: 20 });
    run = craft.finishCraft(craft.edit(run, 'a', { outcome: 'hit' }), 'a');
    expect(craft.bankroll(run)).toMatchObject({ free: 17, locked: 3, total: 20 });
    run = craft.sell(craft.edit(run, 'a', { soldFor: '9' }), 'a');
    expect(craft.bankroll(run)).toMatchObject({ free: 26, locked: 0, total: 26 });
    expect(run.open).toBeNull();
    const s = craft.summary(run);
    expect(s).toMatchObject({ real: 6, hits: 1 });
    expect(s.luck).toBeCloseTo(6 - 0.88);
  });
  it('keeps the expectation from the day it was bought', () => {
    const run = craft.edit(bought(), 'a', { hitPrices: '1 1 1', chance: 5 });
    expect(first(run).bought!.expected).toBeCloseTo(0.88);
  });
  it('cannot skip a step, overspend or be dropped after the purchase', () => {
    const wrong = withContract({ stage: 'buy', price: '19.5' });
    expect(craft.buy(wrong, 'a')).toEqual(wrong);
    const priced = withContract();
    expect(craft.buy(priced, 'a')).toEqual(priced);
    expect(craft.finishCraft(bought(), 'a')).toEqual(bought());
    expect(craft.sell(craft.edit(bought(), 'a', { soldFor: '9' }), 'a').contracts[0]!.stage).toBe('craft');
    expect(craft.drop(bought(), 'a').contracts).toHaveLength(1);
    expect(craft.drop(priced, 'a').contracts).toHaveLength(0);
  });
});

describe('reading the crafted item', () => {
  it('tells a hit from a miss for every contract', () => {
    for (const item of CRAFT_ITEM_IDS)
      for (const method of CRAFT_METHOD_IDS) {
        const before = sampleItem(item, method, false);
        const read = (after: string) => craft.readOutcome({ item, method, before, after })?.outcome;
        expect([item, method, read(sampleItem(item, method, true)), read(before)]).toEqual([
          item,
          method,
          'hit',
          'miss',
        ]);
      }
  });
  it('lists what changed and ignores roll ranges', () => {
    const before = 'Item Class: Boots\nRarity: Rare\nA\nB\n--------\n30% increased Movement Speed\n+12 to Dexterity';
    const after = before
      .replace('30%', '30(28-32)%')
      .replace('+12 to Dexterity', '{ Suffix Modifier "x" }\n+31(31-35)% to Cold Resistance (fractured)');
    expect(craft.readOutcome({ item: 'boots', method: 'rescue', before, after })).toEqual({
      outcome: 'miss',
      added: [{ text: '+31% to Cold Resistance', locked: true }],
      gone: ['+12 to Dexterity'],
    });
  });
  it('needs the good mod to be the locked one', () => {
    const after = 'Rarity: Rare\n30% increased Movement Speed\n+34% to Fire Resistance (fractured)';
    expect(craft.readOutcome({ item: 'boots', method: 'lock', before: '', after })?.outcome).toBe('miss');
  });
  it('refuses other text', () => {
    expect(craft.readOutcome({ item: 'boots', method: 'fill', before: '', after: 'hello' })).toBeNull();
  });
});

describe('trade links', () => {
  const open = async (url: string) => {
    const code = url.split('/').at(-1)!.replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(code), (c) => c.charCodeAt(0));
    return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
  };
  it('carry the whole search in the address', async () => {
    const query = tradeQuery({ item: 'boots', method: 'fill' }, 'hit');
    const url = await tradeLink(query);
    expect(url.startsWith(`https://pathofexile2.com/trade/search/poe2/${encodeURIComponent(LEAGUE)}/H4sI`)).toBe(true);
    expect(url).toMatch(/^[\w:/.%-]+$/);
    expect(await open(url)).toEqual(query);
  });
  const ids = (q: TradeQuery) => q.stats.flatMap((s) => s.filters.map((f) => `${s.type} ${f.id}`));
  it('ask for what each contract needs', () => {
    const fill = tradeQuery({ item: 'boots', method: 'fill' }, 'buy', 1.239);
    expect(ids(fill)).toContain('and pseudo.pseudo_number_of_empty_suffix_mods');
    expect(fill.stats[1]).toMatchObject({ type: 'count', value: { min: 1 } });
    expect(fill.filters.trade_filters).toEqual({ filters: { price: { option: 'divine', max: 1.23 } } });
    const lock = tradeQuery({ item: 'ring', method: 'lock' }, 'buy');
    expect(ids(lock)).toContain('not pseudo.pseudo_number_of_desecrated_mods');
    expect(lock.filters.trade_filters).toBeUndefined();
    expect(ids(tradeQuery({ item: 'ring', method: 'lock' }, 'hit'))).toEqual(['and fractured.stat_3299347043']);
    expect(tradeQuery({ item: 'body', method: 'rescue' }, 'hit').stats[1]).toMatchObject({ value: { min: 2 } });
  });
});

describe('a stored run', () => {
  it('survives saving and loading', () => {
    const run = sampleRun();
    expect(cleanRun(JSON.parse(JSON.stringify(run)))).toEqual(run);
    expect(craft.summary(run).closed).toHaveLength(5);
  });
  it('drops what would corrupt the bankroll', () => {
    const [good, ...rest] = sampleRun().contracts;
    const broken = [
      good,
      { ...rest[0], bought: { paid: '5' } },
      { ...rest[1], earned: null },
      { ...rest[2], item: 'hat' },
      null,
    ];
    const run = cleanRun({ start: 20, goal: 5, stake: 900, contracts: broken, open: 'nope' })!;
    expect(run).toMatchObject({ start: 20, goal: 50, stake: 15, haircut: 80, open: null });
    expect(run.contracts).toEqual([good]);
    for (const x of [null, 'x', [], { contracts: 'x' }]) expect(cleanRun(x)).toBeNull();
  });
});

it('has a text for every contract', () => {
  const texts = en as Record<string, string>;
  for (const method of CRAFT_METHOD_IDS)
    for (const part of ['buy', 'do', 'hit', 'miss', 'materials', '1', '2', '3', '4'])
      expect([method, part, typeof texts[`craft.${method}.${part}`]]).toEqual([method, part, 'string']);
});
