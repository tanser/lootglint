import { CRAFT_ITEMS, CRAFT_METHODS } from '../data/contracts';
import type { Contract, CraftItem, CraftMethod, Outcome, Run } from './craftTypes';

export const NEW_RUN: Run = { start: 20, goal: 50, stake: 15, haircut: 80, sample: false, open: null, contracts: [] };
/** Average return on the money at stake that makes a price a good buy. */
const GOOD_RETURN = 0.25;
/** Fewer prices than this and one bait listing decides the result. */
export const MIN_PRICES = 3;

/** Accepts 1.5 and 1,5. Returns null for anything that is not a plain number. */
export function amount(text: string): number | null {
  const s = text.trim().replace(',', '.');
  return /^(\d+(\.\d*)?|\.\d+)$/.test(s) ? Number(s) : null;
}

/** Prices separated by spaces. Returns null when one of them cannot be read. */
export function priceList(text: string): number[] | null {
  const all = text
    .split(/[\s;]+/)
    .filter(Boolean)
    .map((p) => amount(p.replace(/,$/, '')));
  return all.every((n) => n !== null) ? all : null;
}

export function median(list: number[]): number {
  const s = [...list].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

export const newContract = (id: string, item: CraftItem, method: CraftMethod): Contract => ({
  id,
  item,
  method,
  stage: 'price',
  hitPrices: '',
  missPrices: '',
  materials: method === 'rescue' ? CRAFT_ITEMS[item].mark.cost : CRAFT_METHODS[method].materials,
  chance: CRAFT_METHODS[method].chance,
  price: '',
  before: '',
  after: '',
  outcome: '',
  soldFor: '',
});

/** Money that has left the bankroll for this contract. Materials are spent when the craft is made. */
export function spentOn(c: Contract): number {
  if (!c.bought) return 0;
  return c.bought.paid + (c.stage === 'sell' || c.stage === 'done' ? c.bought.materials : 0);
}
export const profitOf = (c: Contract) => (c.earned ?? 0) - spentOn(c);

export function bankroll(run: Run) {
  let free = run.start;
  let locked = 0;
  for (const c of run.contracts) {
    if (c.stage === 'done') free += profitOf(c);
    else {
      free -= spentOn(c);
      locked += spentOn(c);
    }
  }
  const total = free + locked;
  return { free, locked, total, limit: Math.max(0, (total * run.stake) / 100) };
}

export type Missing = 'unreadable' | 'hitPrices' | 'missPrices' | 'materials';
export type Deal = {
  /** What the player counts on getting, after the haircut. */
  hit: number;
  miss: number;
  askHit: number;
  askMiss: number;
  chance: number;
  materials: number;
  /** Above this price the contract loses money on average. */
  breakEven: number;
  /** Highest price that is a good buy and that the bankroll allows. Zero or less means there is none. */
  cap: number;
  /** Bankroll needed for a good buy at the player's own limit. */
  needs: number;
  price: number;
  ownPrice: boolean;
  expected: number;
  overLimit: boolean;
};

const average = (hit: number, miss: number, chance: number) => chance * hit + (1 - chance) * miss;

/** No result until the player has looked up real prices: guessed prices would make every deal look good. */
export function evaluate(c: Contract, run: Run): { missing: Missing[]; deal: null } | { missing: []; deal: Deal } {
  const hits = priceList(c.hitPrices);
  const misses = priceList(c.missPrices);
  const materials = amount(c.materials);
  const missing: Missing[] = [];
  if (!hits || !misses) missing.push('unreadable');
  if (hits && hits.length < MIN_PRICES) missing.push('hitPrices');
  if (misses && !misses.length) missing.push('missPrices');
  if (materials === null) missing.push('materials');
  if (missing.length || !hits || !misses || materials === null) return { missing, deal: null };

  const keep = run.haircut / 100;
  const askHit = median(hits);
  const askMiss = median(misses);
  const hit = askHit * keep;
  const miss = askMiss * keep;
  const chance = c.chance / 100;
  const back = average(hit, miss, chance);
  const good = back / (1 + GOOD_RETURN) - materials;
  const money = bankroll(run);
  const cap = Math.min(good, money.limit - materials, money.free - materials);
  const own = amount(c.price);
  const ownPrice = own !== null && own > 0;
  const price = ownPrice ? own : Math.max(0, cap);
  return {
    missing: [],
    deal: {
      hit,
      miss,
      askHit,
      askMiss,
      chance,
      materials,
      breakEven: back - materials,
      cap,
      needs: (Math.max(good, 0) + materials) / (run.stake / 100),
      price,
      ownPrice,
      expected: back - materials - price,
      overLimit: price + materials > money.limit + 1e-9,
    },
  };
}

/** The same deal if the player's guess is twice as good as the truth. */
export function halfChance(d: Deal): Deal {
  const chance = d.chance / 2;
  return { ...d, chance, expected: average(d.hit, d.miss, chance) - d.materials - d.price };
}

/** Exact chances for a number of equal tries: no simulation, so the same input gives the same answer. */
export function spread(d: Deal, tries = 10) {
  const cost = d.materials + d.price;
  const results: { hits: number; chance: number; profit: number }[] = [];
  let ways = 1;
  for (let hits = 0; hits <= tries; hits++) {
    results.push({
      hits,
      chance: ways * d.chance ** hits * (1 - d.chance) ** (tries - hits),
      profit: hits * d.hit + (tries - hits) * d.miss - tries * cost,
    });
    ways = (ways * (tries - hits)) / (hits + 1);
  }
  const ahead = results.reduce((sum, r) => (r.profit > 0 ? sum + r.chance : sum), 0);
  // Profit normally rises with hits, but a miss can be worth more than a hit when prices are odd.
  let reached = 0;
  let badRun = 0;
  for (const r of [...results].sort((a, b) => a.profit - b.profit)) {
    reached += r.chance;
    badRun = r.profit;
    if (reached >= 0.1) break;
  }
  return { results, ahead, badRun };
}

export function summary(run: Run) {
  const closed = run.contracts.filter((c) => c.stage === 'done');
  const profits = closed.map(profitOf);
  const add = (list: number[]) => list.reduce((a, b) => a + b, 0);
  const real = add(profits);
  const expected = add(closed.map((c) => c.bought?.expected ?? 0));
  return {
    closed,
    real,
    expected,
    luck: real - expected,
    hits: closed.filter((c) => c.outcome === 'hit').length,
    expectedHits: add(closed.map((c) => c.chance / 100)),
    best: closed.length ? Math.max(...profits) : 0,
    worst: closed.length ? Math.min(...profits) : 0,
  };
}

// Steps. Each returns a new run, so the interface can undo by keeping the old one.

const change = (run: Run, id: string, next: (c: Contract) => Contract): Run => ({
  ...run,
  contracts: run.contracts.map((c) => (c.id === id ? next(c) : c)),
});
export const edit = (run: Run, id: string, patch: Partial<Contract>) => change(run, id, (c) => ({ ...c, ...patch }));

export const start = (run: Run, id: string, item: CraftItem, method: CraftMethod): Run => ({
  ...run,
  open: id,
  contracts: [...run.contracts, newContract(id, item, method)],
});
/** Only before the purchase: afterwards the money is spent and the log has to say so. */
export const drop = (run: Run, id: string): Run => ({
  ...run,
  open: null,
  contracts: run.contracts.filter((c) => c.id !== id || c.bought),
});

export function canBuy(c: Contract, run: Run): boolean {
  const price = amount(c.price);
  const { deal } = evaluate(c, run);
  return deal !== null && price !== null && price > 0 && price + deal.materials <= bankroll(run).free + 1e-9;
}
export function buy(run: Run, id: string): Run {
  return change(run, id, (c) => {
    const { deal } = evaluate(c, run);
    if (c.stage !== 'buy' || !deal || !canBuy(c, run)) return c;
    const { price: paid, materials, expected, askHit, askMiss } = deal;
    return { ...c, stage: 'craft', bought: { paid, materials, expected, askHit, askMiss } };
  });
}
export const finishCraft = (run: Run, id: string) =>
  change(run, id, (c) => (c.stage === 'craft' && c.outcome ? { ...c, stage: 'sell' } : c));
export function sell(run: Run, id: string): Run {
  const c = run.contracts.find((x) => x.id === id);
  const earned = c ? amount(c.soldFor) : null;
  if (c?.stage !== 'sell' || earned === null) return run;
  return { ...edit(run, id, { stage: 'done', earned }), open: null };
}

// Reading the item

type Line = { text: string; locked: boolean };
const HEADER =
  /^(item class|rarity|item level|requirements|requires|level|str|dex|int|quality|sockets|note|energy shield|evasion rating|armour|spirit|block chance):/i;

/** The lines of an item from the English client, without headers, roll ranges and markers. */
function readLines(text: string): Line[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !/^-+$/.test(l) && !/^\{.*\}$/.test(l) && !HEADER.test(l))
    .map((l) => ({
      text: l
        .replace(/\(-?[\d.]+-+[\d.]+\)/g, '')
        .replace(/\s*\((implicit|fractured|desecrated|crafted|rune|enchant)\)/gi, ''),
      locked: /\(fractured\)/i.test(l),
    }));
}
const reaches = (l: Line, w: { line: RegExp; min: number }) => Number(l.text.match(w.line)?.[1] ?? -1) >= w.min;

export type Reading = { outcome: Outcome; added: Line[]; gone: string[] };

/** Compares the item before and after the craft. Returns null when the text is not an item. */
export function readOutcome(c: Pick<Contract, 'item' | 'method' | 'before' | 'after'>): Reading | null {
  if (!/^\s*(item class:.*\s+)?rarity:/i.test(c.after)) return null;
  const { anchor, wanted, has } = CRAFT_ITEMS[c.item];
  const after = readLines(c.after);
  const before = readLines(c.before);
  const hit =
    c.method === 'lock'
      ? after.some((l) => l.locked && reaches(l, anchor))
      : after.some((l) => reaches(l, anchor)) &&
        wanted.filter((w) => after.some((l) => reaches(l, w))).length >= Math.min(has + 1, wanted.length);
  if (!before.length) return { outcome: hit ? 'hit' : 'miss', added: [], gone: [] };
  return {
    outcome: hit ? 'hit' : 'miss',
    added: after.filter((l) => !before.some((b) => b.text === l.text && b.locked === l.locked)),
    gone: before.filter((b) => !after.some((l) => l.text === b.text)).map((b) => b.text),
  };
}
