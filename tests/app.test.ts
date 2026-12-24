import { expect, it } from 'vitest';
import { DEFAULTS } from '../src/core/builder';
import { clean, fromCode, toCode } from '../src/ui/store';
import { loadPrices } from '../worker/index';

it('round-trips a share link', () => {
  const s = {
    ...DEFAULTS,
    goal: 'run' as const,
    types: ['breach' as const],
    tiers: { 'any-gold': 'high' as const },
    avoid: ['crit'],
  };
  expect(fromCode(`#${toCode(s)}`)).toEqual(s);
});
it('repairs broken or hostile settings', () => {
  expect(
    clean({
      goal: 'x',
      types: ['nope'],
      tiers: { zzz: 'high' },
      minUses: -4,
      stats: { packSize: '9' },
      avoid: ['<b>'],
    }),
  ).toEqual({ ...DEFAULTS, types: [] });
  expect(clean(null)).toEqual(DEFAULTS);
  expect(fromCode('#s-%%%')).toBeNull();
});
it('shapes poe.ninja data', async () => {
  const seen: string[] = [];
  const fake = (async (u: string) => {
    seen.push(u);
    const body = u.endsWith('/leagues')
      ? [{ id: 'A B', name: 'League' }]
      : u.includes('PrecursorTablets')
        ? {
            lines: [
              { name: 'Low', primaryValue: 1 },
              { name: 'High', variant: 'Rare', primaryValue: 9, listingCount: 4 },
              { name: 'Broken' },
            ],
          }
        : { core: { primary: 'divine' } };
    return Response.json(body);
  }) as unknown as typeof fetch;
  expect(await loadPrices('me', fake)).toEqual({
    league: 'League',
    currency: 'divine',
    lines: [
      { name: 'High', variant: 'Rare', value: 9, listings: 4 },
      { name: 'Low', variant: null, value: 1, listings: 0 },
    ],
  });
  expect(seen[1]).toContain('league=A%20B');
});
