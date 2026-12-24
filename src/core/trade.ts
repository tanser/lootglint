import { CRAFT_ITEMS, LEAGUE } from '../data/contracts';
import type { Contract, Outcome } from './craftTypes';

const SITE = 'https://pathofexile2.com/trade/search/poe2';

type Range = { min?: number; max?: number };
type Filter = { id: string; value: Range };
export type TradeQuery = {
  status: { option: string };
  stats: { type: 'and' | 'count' | 'not'; filters: Filter[]; value?: Range }[];
  filters: Record<string, { filters: Record<string, unknown> }>;
};

const modCount = (name: string, value: Range): Filter => ({ id: `pseudo.pseudo_number_of_${name}_mods`, value });

/** `goal`: an item to start on, a finished one, or one where the craft missed. `cap` is in Divine Orbs. */
export function tradeQuery(c: Pick<Contract, 'item' | 'method'>, goal: 'buy' | Outcome, cap = 0): TradeQuery {
  const { category, anchor, wanted, has } = CRAFT_ITEMS[c.item];
  const locked = c.method === 'lock';
  const all: Filter[] = [
    { id: `${locked && goal === 'hit' ? 'fractured' : 'explicit'}.${anchor.stat}`, value: { min: anchor.min } },
  ];
  const stats: TradeQuery['stats'] = [{ type: 'and', filters: all }];
  const misc: Record<string, unknown> = { corrupted: { option: 'false' } };

  if (locked) {
    if (goal === 'buy') {
      all.push(modCount('affix', { min: 4, max: 4 }));
      stats.push({ type: 'not', filters: [modCount('desecrated', { min: 1 })] });
    }
  } else {
    const need = goal === 'hit' ? has + 1 : has;
    if (need)
      stats.push({
        type: 'count',
        filters: wanted.map((w) => ({ id: `explicit.${w.stat}`, value: { min: w.min } })),
        value: { min: need },
      });
    if (goal === 'buy')
      all.push(c.method === 'fill' ? modCount('empty_suffix', { min: 1 }) : modCount('affix', { min: 5 }));
  }
  if (goal === 'buy') misc.fractured_item = { option: 'false' };
  else if (locked && goal === 'miss') misc.fractured_item = { option: 'true' };

  // Rounded down, so the search never shows an item above the cap.
  const max = Math.floor(cap * 100 + 1e-6) / 100;
  return {
    status: { option: 'securable' },
    stats,
    filters: {
      type_filters: { filters: { category: { option: category }, rarity: { option: 'rare' }, ilvl: { min: 75 } } },
      misc_filters: { filters: misc },
      ...(max > 0 && { trade_filters: { filters: { price: { option: 'divine', max } } } }),
    },
  };
}

/**
 * A link that opens the official trade site with the filters filled in. The site keeps a search in
 * its own address as gzipped JSON in base64url, so this only builds an address: Lootglint sends no
 * request to the site, the player opens it.
 */
export async function tradeLink(query: TradeQuery): Promise<string> {
  const zipped = new Blob([JSON.stringify(query)]).stream().pipeThrough(new CompressionStream('gzip'));
  const bytes = new Uint8Array(await new Response(zipped).arrayBuffer());
  const code = btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `${SITE}/${encodeURIComponent(LEAGUE)}/${code}`;
}
