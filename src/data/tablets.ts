import type { Mod, TabletType } from '../core/types';
import otherTexts from './other-tablet-texts.json';

/** When the texts and tiers below were collected, and the patch that was live then. */
export const DATA_INFO = {
  patch: '1.0.1',
  checked: '2026-12-24',
  /** Guides for 1.0 first. The 0.5 guides only fill gaps, because their prices are from older leagues. */
  sources: [
    {
      name: 'GAMES.GG, 1.0',
      url: 'https://games.gg/path-of-exile-2/guides/path-of-exile-2-irradiated-tablet-farm-guide/',
    },
    { name: 'poe2note, 1.0 listings', url: 'https://note.com/poe2note/n/nb28d28c8f312?hl=en' },
    { name: 'LepreStore, 1.0', url: 'https://leprestore.com/guides/poe-2/poe-2-divine-orb-farming-1-0/' },
    {
      name: 'AKRPG, 0.5',
      url: 'https://www.akrpg.com/news/1064--poe-2-precursor-tablets-guide-best-mods-price-reroll--farm-strategy',
    },
    {
      name: 'MMOEXP, 0.5',
      url: 'https://www.mmoexp.com/News/path-of-exile-2-tablet-farming-guide-how-i-made-500-divines-in-a-single-day.html',
    },
  ],
};

/** `marker` is the implicit line that identifies the type, even on renamed magic and rare tablets. */
export const TABLET_TYPES: Record<TabletType, { name: string; marker: string }> = {
  ritual: { name: 'Ritual', marker: 'Adds Ritual Altars to a Map' },
  breach: { name: 'Breach', marker: 'Adds an Otherworldy Breach to a Map' },
  abyss: { name: 'Abyss', marker: 'Adds Abysses to a Map' },
  delirium: { name: 'Delirium', marker: 'Adds a Mirror of Delirium to a Map' },
  expedition: { name: 'Expedition', marker: 'Adds a Kalguuran Expedition to a Map' },
  temple: { name: 'Temple', marker: 'Adds Vaal Beacons to a Map' },
  overseer: { name: 'Overseer', marker: 'Empowers the Map Boss of a Map' },
  irradiated: { name: 'Irradiated', marker: 'Adds Irradiated to a Map' },
};

/**
 * `#` stands for a rolled number. Several texts on one mod are wordings of the same mod.
 * tier: high = can sell on its own, check = supporting roll, low = no known demand.
 * lead: worth little alone, but guides name it as the base of a good pair. Every high mod is a lead too.
 * boost: map-wide bonus that raises the price of a good mod on any tablet.
 * pair: the only partner of its type that counts in a pair. For Expedition it comes from the maintainer's
 * own stash search (2026-12-24, 1.0.1).
 */
export const TABLET_MODS: Mod[] = [
  // Any tablet
  {
    id: 'any-random-mod',
    type: 'any',
    tier: 'check',
    boost: true,
    text: ['Map has # additional random Modifiers', 'Map has # additional random Modifier'],
  },
  {
    id: 'any-rogue-exile',
    type: 'any',
    tier: 'check',
    boost: true,
    text: ['Map is inhabited by # additional Rogue Exiles', 'Map is inhabited by # additional Rogue Exile'],
  },
  {
    id: 'any-effectiveness',
    type: 'any',
    tier: 'check',
    boost: true,
    text: ['Monsters have #% increased Effectiveness'],
  },
  {
    id: 'any-rare-monsters',
    type: 'any',
    tier: 'check',
    boost: true,
    text: ['Map has #% increased number of Rare Monsters'],
  },
  { id: 'any-monster-rarity', type: 'any', tier: 'check', boost: true, text: ['Map has #% increased Monster Rarity'] },
  { id: 'any-waystones', type: 'any', tier: 'check', text: ['#% increased Quantity of Waystones found in Map'] },
  {
    id: 'any-item-rarity',
    type: 'any',
    tier: 'check',
    boost: true,
    text: ['#% increased Rarity of Items found in Map'],
  },
  { id: 'any-pack-size', type: 'any', tier: 'low', text: ['#% increased Pack Size in Map'] },
  { id: 'any-magic-monsters', type: 'any', tier: 'low', text: ['Map has #% increased Magic Monsters'] },
  { id: 'any-gold', type: 'any', tier: 'low', text: ['#% increased Gold found in Map'] },
  { id: 'any-experience', type: 'any', tier: 'low', text: ['#% increased Experience gain in Map'] },
  {
    id: 'any-rare-chests',
    type: 'any',
    tier: 'low',
    text: ['Map contains # additional Rare Chests', 'Map contains an additional Rare Chest'],
  },
  {
    id: 'any-spirit',
    type: 'any',
    tier: 'low',
    text: ['Map contains # additional Azmeri Spirit', 'Map contains an additional Azmeri Spirit'],
  },
  { id: 'any-essence', type: 'any', tier: 'low', text: ['Map contains an additional Essence'] },
  { id: 'any-circle', type: 'any', tier: 'low', text: ['Map contains an additional Summoning Circle'] },

  { id: 'any-shrine', type: 'any', tier: 'low', text: ['Map contains an additional Shrine'] },
  { id: 'any-strongbox', type: 'any', tier: 'low', text: ['Map contains an additional Strongbox'] },

  // Ritual
  {
    id: 'ritual-rerolls',
    type: 'ritual',
    tier: 'high',
    text: [
      'Ritual Altars in Map allow rerolling Favours # additional times',
      'Ritual Altars in Map allow rerolling Favours an additional time',
    ],
  },
  {
    id: 'ritual-omens',
    type: 'ritual',
    tier: 'check',
    lead: true,
    text: ['Ritual Favours in Map have #% increased chance to be Omens'],
  },
  {
    id: 'ritual-reroll-cost',
    type: 'ritual',
    tier: 'check',
    text: ['Rerolling Favours at Ritual Altars in Map costs #% reduced Tribute'],
  },
  {
    id: 'ritual-defer-cost',
    type: 'ritual',
    tier: 'check',
    text: ['Deferring Favours at Ritual Altars in Map costs #% reduced Tribute'],
  },
  {
    id: 'ritual-tribute',
    type: 'ritual',
    tier: 'check',
    text: ['Monsters Sacrificed at Ritual Altars in Map grant #% increased Tribute'],
  },
  {
    id: 'ritual-free-reroll',
    type: 'ritual',
    tier: 'low',
    text: ['Favours Rerolled at Ritual Altars in Map have #% chance to cost no Tribute'],
  },
  {
    id: 'ritual-defer-sooner',
    type: 'ritual',
    tier: 'low',
    text: ['Favours Deferred at Ritual Altars in Map reappear #% sooner'],
  },
  {
    id: 'ritual-magic',
    type: 'ritual',
    tier: 'low',
    text: ['Revived Monsters from Ritual Altars in Map have #% increased chance to be Magic'],
  },
  {
    id: 'ritual-rare',
    type: 'ritual',
    tier: 'low',
    text: ['Revived Monsters from Ritual Altars in Map have #% increased chance to be Rare'],
  },

  // Breach
  {
    id: 'breach-stabilised',
    type: 'breach',
    tier: 'high',
    text: [
      'Unstable Breaches in Map spawn # additional Rare Monsters when Stabilised',
      'Unstable Breaches in Map spawn an additional Rare Monster when Stabilised',
    ],
  },
  {
    id: 'breach-rare-effect',
    type: 'breach',
    tier: 'check',
    text: ['#% increased Effectiveness of Rare Breach Monsters in Map'],
  },
  {
    id: 'breach-hiveblood',
    type: 'breach',
    tier: 'check',
    lead: true,
    text: ['#% increased Quantity of Hiveblood found in Map'],
  },
  { id: 'breach-wombgifts', type: 'breach', tier: 'check', text: ['#% increased Quantity of Wombgifts found in Map'] },
  {
    id: 'breach-additional',
    type: 'breach',
    tier: 'low',
    text: ['Map has #% chance to contain an additional Breach', 'Map contains an additional Breach'],
  },
  { id: 'breach-density', type: 'breach', tier: 'low', text: ['Breaches in Map have #% increased Pack Size'] },
  {
    id: 'breach-vruun',
    type: 'breach',
    tier: 'low',
    text: ['Unstable Breaches in Map have #% increased chance to contain Vruun, Marshal of Xesht'],
  },
  {
    id: 'breach-waves',
    type: 'breach',
    tier: 'low',
    text: [
      'Breach Hives in Map have # additional waves of Hiveborn Monsters',
      'Breach Hives in Map have an additional wave of Hiveborn Monsters',
    ],
  },

  // Abyss
  {
    id: 'abyss-four',
    type: 'abyss',
    tier: 'high',
    text: ['Map has #% chance to contain four additional Abysses', 'Map contains four additional Abysses'],
  },
  { id: 'abyss-additional', type: 'abyss', tier: 'low', text: ['Map contains an additional Abyss'] },
  {
    id: 'abyss-depths',
    type: 'abyss',
    tier: 'high',
    text: ['Abysses in Map have #% increased chance to lead to an Abyssal Depths'],
  },
  {
    id: 'abyss-pit-effect',
    type: 'abyss',
    tier: 'high',
    text: [
      'Abyssal Monsters have #% increased Effectiveness for each closed Pit, up to 100%',
      'Abyssal Monsters in Map have increased Difficulty and Reward for each closed Pit',
    ],
  },
  {
    id: 'abyss-rares',
    type: 'abyss',
    tier: 'check',
    text: ['# additional Rare Monsters are spawned from Abysses in Map'],
  },
  {
    id: 'abyss-currency',
    type: 'abyss',
    tier: 'check',
    text: ['#% increased chance for Desecrated Currency from Abysses in Map'],
  },
  {
    id: 'abyss-rewards',
    type: 'abyss',
    tier: 'check',
    text: ['Abyss Pits in Map are twice as likely to have Rewards'],
  },
  {
    id: 'abyss-modifiers',
    type: 'abyss',
    tier: 'check',
    text: ['#% increased chance for Abyssal monsters in Map to have Abyssal Modifiers'],
  },
  { id: 'abyss-monsters', type: 'abyss', tier: 'low', text: ['Abysses in Map spawn #% increased Monsters'] },

  // Delirium
  {
    id: 'delirium-splinters',
    type: 'delirium',
    tier: 'check',
    lead: true,
    text: ['#% increased Stack size of Simulacrum Splinters found in Map'],
  },
  {
    id: 'delirium-mirrors',
    type: 'delirium',
    tier: 'check',
    lead: true,
    text: ['Delirium Fog in Map spawns #% increased Fracturing Mirrors'],
  },
  {
    id: 'delirium-shards',
    type: 'delirium',
    tier: 'check',
    text: ['Delirium Fog in Map spawns #% increased Mirror Shards'],
  },
  {
    id: 'delirium-bosses',
    type: 'delirium',
    tier: 'check',
    text: ['Delirium Encounters in Map are #% more likely to spawn Unique Bosses'],
  },
  {
    id: 'delirium-pack',
    type: 'delirium',
    tier: 'low',
    text: ['Delirium Monsters in Map have #% increased Pack Size'],
  },
  { id: 'delirium-fog', type: 'delirium', tier: 'low', text: ['Delirium Fog in Map dissipates #% slower'] },
  {
    id: 'delirium-timer',
    type: 'delirium',
    tier: 'low',
    text: [
      'Slaying Rare Monsters in Map pauses the Delirium Mirror Timer for # seconds',
      'Slaying Rare Monsters in Map pauses the Delirium Mirror Timer for 1 second',
    ],
  },

  // Expedition
  {
    id: 'expedition-remnant',
    type: 'expedition',
    tier: 'high',
    text: ['Expeditions have #% Surpassing chance to contain an additional Verisium Remnant'],
  },
  {
    id: 'expedition-runic-mod',
    type: 'expedition',
    tier: 'check',
    pair: true,
    text: ['Verisium Remnants have #% chance to add an additional Runic Modifier in Map'],
  },
  {
    id: 'expedition-rares',
    type: 'expedition',
    tier: 'check',
    text: ['#% increased number of Rare Expedition Monsters in Map'],
  },
  {
    id: 'expedition-artifacts',
    type: 'expedition',
    tier: 'low',
    text: ['#% increased quantity of Expedition Artifacts dropped by Monsters in Map'],
  },
  {
    id: 'expedition-logbooks',
    type: 'expedition',
    tier: 'low',
    text: ['#% increased Quantity of Expedition Logbooks dropped by Runic Monsters in Map'],
  },
  {
    id: 'expedition-markers',
    type: 'expedition',
    tier: 'low',
    text: ['Map contains #% increased number of Runic Monster Markers'],
  },

  {
    id: 'expedition-verisium',
    type: 'expedition',
    tier: 'low',
    text: ['Monsters from Verisium Remnants drop #% increased Verisium'],
  },

  // Temple
  {
    id: 'temple-crystal',
    type: 'temple',
    tier: 'high',
    text: ['#% chance to gain an additional Crystal from Vaal Beacons in Map'],
  },
  {
    id: 'temple-unique-mod',
    type: 'temple',
    tier: 'high',
    text: ['Unique Monsters have # additional Rare Modifiers', 'Unique Monsters have # additional Rare Modifier'],
  },
  {
    id: 'temple-boss',
    type: 'temple',
    tier: 'check',
    text: ['#% chance to add a Vaal Beacon Unique Monster to the Map'],
  },
  {
    id: 'temple-packs',
    type: 'temple',
    tier: 'low',
    text: ['#% chance for an extra packs of Monsters around Vaal Beacons in Map'],
  },
  {
    id: 'temple-pack-size',
    type: 'temple',
    tier: 'low',
    text: ['#% increased Pack Size for Monsters around Vaal Beacons in Map'],
  },
  {
    id: 'temple-chests',
    type: 'temple',
    tier: 'low',
    text: ['#% increased chance Vaal Beacon Chests are Rare in Map'],
  },

  // Overseer
  {
    id: 'overseer-experience',
    type: 'overseer',
    tier: 'check',
    lead: true,
    text: ['Map Bosses grant #% increased Experience'],
  },
  {
    id: 'overseer-waystones',
    type: 'overseer',
    tier: 'check',
    text: ['#% increased Quantity of Waystones dropped by Map Bosses'],
  },
  {
    id: 'overseer-quantity',
    type: 'overseer',
    tier: 'low',
    text: ['#% increased Quantity of Items dropped by Map Bosses'],
  },
  {
    id: 'overseer-rarity',
    type: 'overseer',
    tier: 'low',
    text: ['#% increased Rarity of Items dropped by Map Bosses'],
  },
  { id: 'overseer-spirits', type: 'overseer', tier: 'low', text: ['Map Bosses are Hunted by Azmeri Spirits'] },

  { id: 'overseer-azmeri', type: 'overseer', tier: 'low', text: ['Map contains # additional Azmeri Spirits'] },
  { id: 'overseer-essences', type: 'overseer', tier: 'low', text: ['Map contains # additional Essences'] },
  { id: 'overseer-shrines', type: 'overseer', tier: 'low', text: ['Map contains # additional Shrines'] },
  { id: 'overseer-strongboxes', type: 'overseer', tier: 'low', text: ['Map contains # additional Strongboxes'] },

  // Any tablet. Irradiated tablets have no mods of their own; the ids are kept for old share links.
  {
    id: 'irradiated-shrines',
    type: 'any',
    tier: 'low',
    text: ['Map has #% increased chance to contain Shrines'],
  },
  {
    id: 'irradiated-strongboxes',
    type: 'any',
    tier: 'low',
    text: ['Map has #% increased chance to contain Strongboxes'],
  },
  {
    id: 'irradiated-essences',
    type: 'any',
    tier: 'low',
    text: ['Map has #% increased chance to contain Essences'],
  },
  {
    id: 'irradiated-exiles',
    type: 'any',
    tier: 'low',
    text: ['Map has #% increased chance to contain Rogue Exiles'],
  },
  {
    id: 'irradiated-circles',
    type: 'any',
    tier: 'low',
    text: ['Map has #% increased chance to contain a Summoning Circle'],
  },
  {
    id: 'irradiated-spirits',
    type: 'any',
    tier: 'low',
    text: ['Map has #% increased chance to contain Azmeri Spirits'],
  },
];

/** Other text on a tablet that a search must not hit by accident. */
export const TABLET_NOISE = [
  'Item Class: Tablet',
  'Rarity: Normal',
  'Rarity: Magic',
  'Rarity: Rare',
  'Rarity: Unique',
  'Item Level: #',
  'Unidentified',
  'Corrupted',
  '# uses remaining',
  '# use remaining',
  ...otherTexts,
  ...Object.values(TABLET_TYPES).flatMap((t) => [t.marker, `${t.name} Tablet`, `${t.name} Precursor Tablet`]),
];
