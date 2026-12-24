import { type AnchorHTMLAttributes, type MouseEvent, useEffect, useState } from 'react';
import { PAGES, type PageId } from '../tools';

/** The one-file preview has no server paths, so there each page is a plain #name. */
export const PREVIEW = import.meta.env.MODE === 'preview';
const MOVE = 'lootglint:move';

export function pageFromLocation(): PageId | null {
  if (PREVIEW) return PAGES.find((p) => `#${p.id}` === location.hash)?.id ?? 'home';
  const path = location.pathname.replace(/\/+$/, '') || '/';
  return PAGES.find((p) => p.path === path)?.id ?? null;
}

const hrefOf = (id: PageId) => (PREVIEW ? `#${id}` : PAGES.find((p) => p.id === id)!.path);

export function go(id: PageId) {
  if (PREVIEW) location.hash = id;
  else {
    history.pushState(null, '', hrefOf(id));
    dispatchEvent(new Event(MOVE));
  }
}

export function usePage(): PageId | null {
  const [page, setPage] = useState(pageFromLocation);
  useEffect(() => {
    const update = () => setPage(pageFromLocation());
    const events = ['popstate', 'hashchange', MOVE];
    for (const e of events) addEventListener(e, update);
    return () => {
      for (const e of events) removeEventListener(e, update);
    };
  }, []);
  return page;
}

export function Link({ to, ...rest }: { to: PageId } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  const onClick = (e: MouseEvent) => {
    // Leave new-tab clicks to the browser.
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    go(to);
  };
  return <a href={hrefOf(to)} onClick={onClick} {...rest} />;
}
