import type { TabletType } from '../core/types';
import { TABLET_TYPES } from './tablets';

/** Made-up items in the game's text layout, for the preview stash and the tests. */
const tablet = (type: TabletType, rarity: string, uses: number, ...mods: string[]) => {
  const t = TABLET_TYPES[type];
  const base = `${t.name} Tablet`;
  const name = rarity === 'Rare' ? `Sample Relic\n${base}` : base;
  return [
    `Item Class: Tablet\nRarity: ${rarity}\n${name}`,
    'Item Level: 80',
    `${t.marker}\n${uses} use${uses === 1 ? '' : 's'} remaining (implicit)`,
    ...(mods.length ? [mods.join('\n')] : []),
  ].join('\n--------\n');
};
const waystone = (tier: number, rarity: number, pack: number, rares: number, drop: number, ...mods: string[]) =>
  [
    `Item Class: Waystones\nRarity: Rare\nSample Path\nWaystone (Tier ${tier})`,
    `Waystone Tier: ${tier}\nRevives Available: 2\nItem Rarity: +${rarity}%\nPack Size: +${pack}%\nRare Monsters: +${rares}%\nWaystone Drop Chance: +${drop}%`,
    'Item Level: 80',
    mods.join('\n'),
    'Can be used in a Map Device, allowing you to enter a Map. Waystones can only be used once.',
  ].join('\n--------\n');

export const SAMPLE_TABLETS = [
  tablet(
    'ritual',
    'Rare',
    10,
    'Ritual Altars in Map allow rerolling Favours 2 additional times',
    'Ritual Favours in Map have 48% increased chance to be Omens',
    '28% increased Gold found in Map',
  ),
  tablet('breach', 'Magic', 10, 'Breaches in Map have 8% increased Pack Size', '30% increased Gold found in Map'),
  tablet('abyss', 'Normal', 10),
  tablet(
    'irradiated',
    'Magic',
    10,
    'Map has 34% increased chance to contain Shrines',
    '10% increased Rarity of Items found in Map',
  ),
  tablet(
    'breach',
    'Rare',
    8,
    'Unstable Breaches in Map spawn an additional Rare Monster when Stabilised',
    '6% increased Pack Size in Map',
    '35% increased Quantity of Hiveblood found in Map',
  ),
  tablet(
    'delirium',
    'Rare',
    10,
    'Delirium Fog in Map spawns 40% increased Fracturing Mirrors',
    'Monsters have 12% increased Effectiveness',
    '15% increased Experience gain in Map',
  ),
  tablet(
    'overseer',
    'Magic',
    10,
    '18% increased Rarity of Items dropped by Map Bosses',
    'Map contains an additional Essence',
  ),
  tablet(
    'irradiated',
    'Rare',
    10,
    'Map has 1 additional random Modifier',
    '34% increased Quantity of Waystones found in Map',
    'Map has 28% increased number of Rare Monsters',
  ),
  tablet(
    'ritual',
    'Magic',
    2,
    'Favours Deferred at Ritual Altars in Map reappear 30% sooner',
    '9% increased Rarity of Items found in Map',
  ),
  tablet(
    'expedition',
    'Rare',
    9,
    'Expeditions have 60% Surpassing chance to contain an additional Verisium Remnant',
    'Verisium Remnants have 35% chance to add an additional Runic Modifier in Map',
    'Map has 17% increased Monster Rarity',
  ),
  tablet(
    'temple',
    'Magic',
    10,
    '25% increased chance Vaal Beacon Chests are Rare in Map',
    'Map contains an additional Summoning Circle',
  ),
  tablet('delirium', 'Normal', 10),
  tablet(
    'abyss',
    'Rare',
    10,
    'Abysses in Map have 45% increased chance to lead to an Abyssal Depths',
    '2 additional Rare Monsters are spawned from Abysses in Map',
  ),
  tablet(
    'irradiated',
    'Magic',
    1,
    'Map has 38% increased Magic Monsters',
    'Map has 31% increased chance to contain Essences',
  ),
  tablet('breach', 'Magic', 10, 'Map is inhabited by 1 additional Rogue Exile', '26% increased Gold found in Map'),
  tablet(
    'overseer',
    'Rare',
    10,
    'Map Bosses grant 32% increased Experience',
    '22% increased Quantity of Waystones dropped by Map Bosses',
    '14% increased Experience gain in Map',
  ),
];

export const SAMPLE_WAYSTONES = [
  waystone(15, 62, 34, 41, 85, 'Monsters deal 22% of Damage as Extra Fire', 'Monsters fire 2 additional Projectiles'),
  waystone(15, 18, 12, 0, 60, 'Monsters are Evasive'),
  waystone(14, 45, 26, 33, 95, 'Players have 40% less Recovery Rate of Life and Energy Shield'),
  waystone(15, 44, 21, 38, 110, 'Monsters have 45% increased Stun Buildup', '24% increased Monster Movement Speed'),
  waystone(
    16,
    105,
    48,
    70,
    130,
    'Monster Damage Penetrates 15% Elemental Resistances',
    'Players are Cursed with Enfeeble',
  ),
  waystone(12, 9, 8, 15, 45, 'Monsters are Armoured'),
  waystone(15, 30, 40, 22, 75, 'Monsters have 30% chance to Poison on Hit'),
  waystone(15, 52, 24, 30, 90, '35% more Monster Life'),
  waystone(13, 0, 15, 20, 55, 'Monsters have 260% increased Critical Hit Chance'),
  waystone(15, 40, 20, 30, 70, 'Players gain 30% reduced Flask Charges'),
  waystone(11, 22, 5, 0, 40, 'Monsters have 40% increased Shock Chance'),
  waystone(16, 28, 18, 25, 65, '24% increased Monster Damage'),
];
