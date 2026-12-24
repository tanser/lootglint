/**
 * Price service (Cloudflare Worker). poe.ninja asks apps to go through their own backend
 * and refreshes PoE2 data about hourly, so each result is kept for one hour.
 */
const API = 'https://poe.ninja/poe2/api/economy';
const HOUR = 3600;

type Env = { CONTACT: string; ALLOWED_ORIGIN: string };
type Line = { name?: string; variant?: string | null; primaryValue?: number; listingCount?: number };

export async function loadPrices(contact: string, get: typeof fetch = fetch) {
  const read = async (path: string) => {
    const r = await get(API + path, { headers: { 'User-Agent': `lootglint/0.1 (contact: ${contact})` } });
    if (!r.ok) throw new Error(`poe.ninja answered ${r.status}`);
    return r.json();
  };
  // The first league in the list is the current challenge league.
  const leagues = (await read('/leagues')) as { id: string; name: string }[];
  const league = leagues[0];
  if (!league) throw new Error('No league');
  const q = `league=${encodeURIComponent(league.id)}`;
  const [tablets, exchange] = (await Promise.all([
    read(`/stash/current/item/overview?${q}&type=PrecursorTablets`),
    read(`/exchange/current/overview?${q}&type=Currency`),
  ])) as [{ lines?: Line[] }, { core?: { primary?: string } }];
  return {
    league: league.name,
    currency: exchange.core?.primary ?? '',
    lines: (tablets.lines ?? [])
      .filter((l) => l.name && typeof l.primaryValue === 'number')
      .map((l) => ({
        name: l.name!,
        variant: l.variant ?? null,
        value: l.primaryValue!,
        listings: l.listingCount ?? 0,
      }))
      .sort((a, b) => b.value - a.value),
  };
}

export default {
  async fetch(request: Request, env: Env, ctx: { waitUntil(p: Promise<unknown>): void }): Promise<Response> {
    const url = new URL(request.url);
    if (request.method !== 'GET' || url.pathname !== '/prices') return new Response('Not found', { status: 404 });
    const cache = (caches as unknown as { default: Cache }).default;
    const key = new Request(`${url.origin}/prices`);
    const hit = await cache.match(key);
    if (hit) return hit;
    try {
      const res = Response.json(await loadPrices(env.CONTACT), {
        headers: { 'Cache-Control': `public, max-age=${HOUR}`, 'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN },
      });
      ctx.waitUntil(cache.put(key, res.clone()));
      return res;
    } catch {
      return Response.json(
        { error: 'Prices are unavailable' },
        { status: 502, headers: { 'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN } },
      );
    }
  },
};
