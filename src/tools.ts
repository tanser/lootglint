import type { Key } from './i18n';

/**
 * Every page of the site. The home page, the navigation, the page titles and the sitemap are all
 * built from this list, so a new tool needs one entry here and one component in src/ui/App.tsx.
 */
export type PageId = 'home' | 'tablets' | 'waystones' | 'check' | 'craft' | 'about';
export type Page = { id: PageId; path: string; title: Key; summary: Key; tool: boolean };

export const PAGES: Page[] = [
  { id: 'home', path: '/', title: 'home.title', summary: 'home.summary', tool: false },
  { id: 'tablets', path: '/tablets', title: 'tablets.title', summary: 'tablets.summary', tool: true },
  { id: 'waystones', path: '/waystones', title: 'waystones.title', summary: 'waystones.summary', tool: true },
  { id: 'check', path: '/check', title: 'check.title', summary: 'check.summary', tool: true },
  { id: 'craft', path: '/craft-run', title: 'craft.title', summary: 'craft.summary', tool: true },
  { id: 'about', path: '/about', title: 'about.title', summary: 'about.summary', tool: false },
];

export const TOOLS = PAGES.filter((p) => p.tool);
/** Ideas, not promises: shown as plain text on the home page until they work. */
export const PLANNED: Key[] = ['planned.upgrades', 'planned.prices', 'planned.ledger', 'planned.builds'];
export const SITE = 'https://lootglint.com';
export const REPO = 'https://github.com/tanser/lootglint';
