import { useEffect, useState } from 'react';

export type Prices = {
  league: string;
  currency: string;
  lines: { name: string; variant: string | null; value: number; listings: number }[];
};

/** Set VITE_PRICE_API to the address of the worker. Without it the page works, only without prices. */
export function usePrices(): Prices | null {
  const [prices, setPrices] = useState<Prices | null>(null);
  useEffect(() => {
    const base = import.meta.env.VITE_PRICE_API as string | undefined;
    if (!base) return;
    const stop = new AbortController();
    fetch(`${base}/prices`, { signal: stop.signal })
      .then((r) => (r.ok ? (r.json() as Promise<Prices>) : null))
      .then((p) => p && setPrices(p))
      .catch(() => undefined);
    return () => stop.abort();
  }, []);
  return prices;
}
