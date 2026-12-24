import type { Pair } from '../core/types';

/**
 * Two mods that sell together, best first. `ask` is the lowest asking price in Divine Orbs, rounded,
 * among the cheapest ten listings with 10 uses left. Read on the official trade site on 2026-12-24 and
 * 25, patch 1.0.1. These are asking prices, not sales, and they change fast.
 */
export const PAIRS: Pair[] = [
  { type: 'expedition', mods: ['expedition-remnant', 'any-random-mod'], ask: 28 },
  { type: 'ritual', mods: ['ritual-rerolls', 'ritual-omens'], ask: 16 },
  { type: 'expedition', mods: ['expedition-remnant', 'expedition-runic-mod'], ask: 8 },
  { type: 'ritual', mods: ['ritual-rerolls', 'ritual-tribute'], ask: 8 },
  { type: 'abyss', mods: ['abyss-depths', 'any-random-mod'], ask: 8 },
  { type: 'ritual', mods: ['ritual-rerolls', 'any-random-mod'], ask: 7 },
  // One listing asked 3.5, the next nine 6 to 10.
  { type: 'breach', mods: ['breach-stabilised', 'any-random-mod'], ask: 6 },
  { type: 'expedition', mods: ['expedition-remnant', 'any-rare-monsters'], ask: 4 },
  { type: 'abyss', mods: ['abyss-four', 'any-random-mod'], ask: 4 },
  { type: 'temple', mods: ['temple-unique-mod', 'temple-boss'], ask: 2.5 },
  { type: 'expedition', mods: ['expedition-remnant', 'any-effectiveness'], ask: 2 },
  { type: 'breach', mods: ['breach-stabilised-one', 'any-random-mod'], ask: 2 },
  { type: 'irradiated', mods: ['any-waystones', 'any-random-mod'], ask: 2 },
  { type: 'expedition', mods: ['expedition-remnant', 'any-monster-rarity'], ask: 1.5 },
  { type: 'breach', mods: ['breach-stabilised', 'any-effectiveness'], ask: 1.5 },
  { type: 'delirium', mods: ['delirium-splinters', 'delirium-mirrors'], ask: 1 },
  { type: 'delirium', mods: ['delirium-splinters', 'any-random-mod'], ask: 1 },
  { type: 'delirium', mods: ['delirium-mirrors', 'any-random-mod'], ask: 1 },
];
