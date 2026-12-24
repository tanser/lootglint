import type { CraftItem, CraftMethod } from '../core/craftTypes';

/** The trade site needs the exact league name. Update it with every league. */
export const LEAGUE = 'Conquerors of Wraeclast';

/**
 * Material prices are only a starting value that the player can change.
 * Source: poe.ninja rates shown on poexile.tools, read on the date below. The Exalted Orb is from
 * timesaver.gg on the same day (296 to one Divine Orb).
 */
export const CRAFT_INFO = { checked: '2026-12-24', patch: '1.0.1', priceSource: 'https://poexile.tools/currency' };

type Wanted = { stat: string; min: number };
type ItemData = {
  category: string;
  /** The mod that makes the item worth starting on. `line` reads it from the English client. */
  anchor: Wanted & { line: RegExp };
  /** Any of these counts as a good second mod. */
  wanted: (Wanted & { line: RegExp })[];
  /** How many of the wanted mods the item already has when it is bought. */
  has: number;
  /** The basic Forgemark material for this item, and its price if one was found. */
  mark: { name: string; cost: string };
};

const RESISTANCES = [
  { stat: 'stat_3372524247', min: 30, line: /^\+(\d+)% to Fire Resistance$/i },
  { stat: 'stat_4220027924', min: 30, line: /^\+(\d+)% to Cold Resistance$/i },
  { stat: 'stat_1671376347', min: 30, line: /^\+(\d+)% to Lightning Resistance$/i },
  { stat: 'stat_2923486259', min: 18, line: /^\+(\d+)% to Chaos Resistance$/i },
];
const LIFE = { stat: 'stat_3299347043', line: /^\+(\d+) to maximum Life$/i };

/** Trade filter ids come from Exiled Exchange 2 (MIT), see THIRD_PARTY_NOTICES.md. */
export const CRAFT_ITEMS: Record<CraftItem, ItemData> = {
  boots: {
    category: 'armour.boots',
    anchor: { stat: 'stat_2250533757', min: 30, line: /^(\d+)% increased Movement Speed$/i },
    wanted: RESISTANCES,
    has: 1,
    mark: { name: 'Scarlet Hide', cost: '0.004' },
  },
  ring: {
    category: 'accessory.ring',
    anchor: { ...LIFE, min: 80 },
    wanted: RESISTANCES,
    has: 1,
    mark: { name: 'Vermilion Gold', cost: '' },
  },
  wand: {
    category: 'weapon.wand',
    anchor: { stat: 'stat_124131830', min: 4, line: /^\+(\d+) to Level of all Spell Skills$/i },
    wanted: [{ stat: 'stat_2891184298', min: 20, line: /^(\d+)% increased Cast Speed$/i }],
    has: 0,
    mark: { name: 'Crimson Iron', cost: '0.004' },
  },
  body: {
    category: 'armour.chest',
    anchor: { ...LIFE, min: 100 },
    wanted: RESISTANCES,
    has: 1,
    mark: { name: 'Scarlet Hide', cost: '0.004' },
  },
};
export const CRAFT_ITEM_IDS = Object.keys(CRAFT_ITEMS) as CraftItem[];

/**
 * `known` means the chance follows from the rules: a Fracturing Orb locks one of four mods, and we
 * assume each is equally likely. The others depend on mod weights, so the player estimates them.
 */
export const CRAFT_METHODS: Record<CraftMethod, { chance: number; known: boolean; materials: string }> = {
  fill: { chance: 30, known: false, materials: '0.04' },
  lock: { chance: 25, known: true, materials: '2.7' },
  rescue: { chance: 20, known: false, materials: '' },
};
export const CRAFT_METHOD_IDS = Object.keys(CRAFT_METHODS) as CraftMethod[];
