export type Tier = 'high' | 'check' | 'low';
export type Goal = 'sell' | 'run' | 'clean';
export type ItemKind = 'tablet' | 'waystone';
export type TabletType =
  'ritual' | 'breach' | 'abyss' | 'delirium' | 'expedition' | 'temple' | 'overseer' | 'irradiated';
export type WaystoneStat = 'itemRarity' | 'packSize' | 'rareMonsters' | 'dropChance';
export type Mod = {
  id: string;
  type: TabletType | 'any';
  tier: Tier;
  text: string[];
};

export type Pair = { type: TabletType; mods: [string, string]; ask: number };

export type Settings = {
  goal: Goal;
  kind: ItemKind;
  types: TabletType[];
  tiers: Record<string, Tier>;
  minUses: number;
  minTier: number;
  stats: Record<WaystoneStat, number>;
  avoid: string[];
};

export type SearchString = { id: string; value: string; fits: boolean };
