import type { WaystoneStat } from '../core/types';

/** Totals printed at the top of a waystone. `find` is the shortest text unique to that line. */
export const WAYSTONE_STATS: Record<WaystoneStat, { label: string; find: string; max: number; step: number }> = {
  itemRarity: { label: 'Item Rarity', find: 'm rarity: \\+', max: 150, step: 5 },
  packSize: { label: 'Pack Size', find: 'k size: \\+', max: 100, step: 5 },
  rareMonsters: { label: 'Rare Monsters', find: 'e monsters: \\+', max: 150, step: 5 },
  dropChance: { label: 'Waystone Drop Chance', find: 'chance: \\+', max: 300, step: 5 },
};

export type WaystoneMod = { id: string; text: string[] };

/** Mods players commonly skip. None is excluded until the player ticks it. */
export const WAYSTONE_MODS: WaystoneMod[] = [
  {
    id: 'recovery',
    text: [
      'Players have #% less Recovery Rate of Life and Energy Shield',
      'Players have #% less Recovery Rate of Life, Mana and Energy Shield',
    ],
  },
  { id: 'less-max', text: ['Players have #% less maximum Life and Energy Shield'] },
  { id: 'less-defences', text: ['Players have #% less Armour, Evasion and Energy Shield'] },
  { id: 'cooldown', text: ['Players have #% less Cooldown Recovery Rate'] },
  { id: 'flask', text: ['Players gain #% reduced Flask Charges'] },
  { id: 'marked', text: ['Players are Marked for Death for # seconds'] },
  {
    id: 'weakness',
    text: ['Players are Cursed with Elemental Weakness', 'Players are periodically Cursed with Elemental Weakness'],
  },
  { id: 'enfeeble', text: ['Players are Cursed with Enfeeble', 'Players are periodically Cursed with Enfeeble'] },
  {
    id: 'chains',
    text: ['Players are Cursed with Temporal Chains', 'Players are periodically Cursed with Temporal Chains'],
  },
  { id: 'penetration', text: ['Monster Damage Penetrates #% Elemental Resistances'] },
  { id: 'crit', text: ['Monsters have #% increased Critical Hit Chance'] },
  {
    id: 'steal-charges',
    text: [
      'Monsters have #% chance to steal Power, Frenzy and Endurance charges on Hit',
      'Monsters steal Power, Frenzy and Endurance charges on Hit',
    ],
  },
  { id: 'armour-break', text: ['Monsters Break Armour equal to #% of Physical Damage dealt'] },
  { id: 'extra-fire', text: ['Monsters deal #% of Damage as Extra Fire'] },
  { id: 'extra-cold', text: ['Monsters deal #% of Damage as Extra Cold'] },
  { id: 'extra-lightning', text: ['Monsters deal #% of Damage as Extra Lightning'] },
  { id: 'extra-chaos', text: ['Monsters deal #% of Damage as Extra Chaos'] },
  { id: 'projectiles', text: ['Monsters fire # additional Projectiles'] },
  { id: 'resistances', text: ['#% Monster Elemental Resistances'] },
  { id: 'bleed', text: ['Monsters have #% chance to inflict Bleeding on Hit'] },
  { id: 'poison', text: ['Monsters have #% chance to Poison on Hit'] },
  { id: 'vines', text: ['Monsters inflict # Grasping Vines on Hit', 'Monsters inflict # Grasping Vine on Hit'] },
];

export const WAYSTONE_NOISE = [
  'Item Class: Waystones',
  'Rarity: Normal',
  'Rarity: Magic',
  'Rarity: Rare',
  'Waystone (Tier #)',
  'Waystone Tier: #',
  'Revives Available: #',
  'Monster Level: #',
  'Pack Size: +#%',
  'Magic Monsters: +#%',
  'Rare Monsters: +#%',
  'Waystone Drop Chance: +#%',
  'Item Rarity: +#%',
  'Monster Rarity: +#%',
  'Monster Effectiveness: +#%',
  'Item Level: #',
  'Can be used in a Map Device, allowing you to enter a Map. Waystones can only be used once.',
  'Corrupted',
  'Unidentified',
  '#% increased Monster Damage',
  '#% increased Monster Movement Speed',
  '#% increased Monster Attack Speed',
  '#% increased Monster Cast Speed',
  '#% more Monster Life',
  '#% increased number of Rare Monsters',
  '#% increased Magic Monsters',
  '#% increased number of Monster Packs',
  'Monsters are Armoured',
  'Monsters are Evasive',
  'Monsters have #% increased Accuracy Rating',
  'Monsters have #% increased Stun Buildup',
  'Monsters have #% increased Freeze Buildup',
  'Monsters have #% increased Shock Chance',
  'Monsters inflict #% increased Flammability Magnitude',
  'Monsters have #% increased Ailment Threshold',
  'Monsters have #% increased Stun Threshold',
  '#% less effect of Curses on Monsters',
  'Monsters gain #% of maximum Life as Extra maximum Energy Shield',
  'Monsters take #% reduced Extra Damage from Critical Hits',
  'Rare Monsters have # additional Modifier',
  'Monsters have #% increased Effectiveness',
];
