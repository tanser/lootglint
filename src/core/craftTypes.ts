export type CraftItem = 'boots' | 'ring' | 'wand' | 'body';
export type CraftMethod = 'fill' | 'lock' | 'rescue';
export type Outcome = 'hit' | 'miss';
export type Stage = 'price' | 'buy' | 'craft' | 'sell' | 'done';

/** What the player types stays text, so a half-written number is never lost. Prices are in Divine Orbs. */
export type Contract = {
  id: string;
  item: CraftItem;
  method: CraftMethod;
  stage: Stage;
  hitPrices: string;
  missPrices: string;
  materials: string;
  /** Percent. */
  chance: number;
  price: string;
  before: string;
  after: string;
  outcome: Outcome | '';
  soldFor: string;
  /** Set when the player buys, and never recalculated: later price changes must not rewrite a decision. */
  bought?: { paid: number; materials: number; expected: number; askHit: number; askMiss: number };
  /** Set when the item sells. */
  earned?: number;
};

export type Run = {
  start: number;
  goal: number;
  /** Most of the bankroll to risk on one contract, in percent. */
  stake: number;
  /** Share of an asking price the player counts on, in percent. */
  haircut: number;
  sample: boolean;
  open: string | null;
  contracts: Contract[];
};
