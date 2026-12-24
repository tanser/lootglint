import { buy, edit, finishCraft, NEW_RUN, sell, start } from '../core/craft';
import type { CraftItem, Outcome, Run } from '../core/craftTypes';

/** Made-up prices that show what a run looks like. Built with the real steps, so it cannot drift from them. */
export function sampleRun(): Run {
  let run: Run = { ...NEW_RUN, sample: true };
  let n = 0;
  const add = (item: CraftItem, hitPrices: string, missPrices: string, chance: number, price: string) => {
    const id = `sample-${++n}`;
    run = edit(start(run, id, item, 'fill'), id, { hitPrices, missPrices, chance, price });
    return id;
  };
  const close = (id: string, outcome: Outcome, soldFor: string) => {
    run = buy(edit(run, id, { stage: 'buy' }), id);
    run = finishCraft(edit(run, id, { outcome }), id);
    run = sell(edit(run, id, { soldFor }), id);
  };
  close(add('boots', '6 6.5 7', '1.2', 30, '1.2'), 'miss', '0.9');
  close(add('ring', '6 7 7.5', '1.6', 30, '1.5'), 'hit', '5.5');
  close(add('wand', '9 10 11', '1.8', 25, '2'), 'miss', '1.4');
  close(add('boots', '6 6.5 7', '1.2', 30, '1.1'), 'hit', '5');
  close(add('ring', '6 7 7.5', '1.6', 30, '1.8'), 'miss', '1.1');
  const wand = add('wand', '9 10 11', '2', 25, '2.2');
  run = buy(edit(run, wand, { stage: 'buy' }), wand);
  const boots = add('boots', '4.5 5 5 5.5', '1 1.2', 25, '1.4');
  return { ...run, open: boots };
}

const ANCHOR: Record<CraftItem, string> = {
  boots: '30% increased Movement Speed',
  ring: '+92 to maximum Life',
  wand: '+4 to Level of all Spell Skills',
  body: '+112 to maximum Life',
};
/** A made-up item text, so a player can try the reader without the game. */
export function sampleItem(item: CraftItem, method: 'fill' | 'lock' | 'rescue', crafted: boolean): string {
  const wand = item === 'wand';
  const lock = (on: boolean) => (on ? ' (fractured)' : '');
  return [
    'Rarity: Rare',
    'Sample Item',
    '--------',
    'Item Level: 80',
    '--------',
    ANCHOR[item] + lock(crafted && method === 'lock'),
    wand ? '72% increased Spell Damage' : '+34% to Fire Resistance',
    '+41 to maximum Mana',
    ...(method === 'lock' ? ['+18 to Intelligence'] : []),
    ...(method === 'rescue' ? ['+9 to Strength'] : []),
    ...(method === 'rescue' && !crafted ? ['+12 to Dexterity'] : []),
    ...(crafted && method !== 'lock'
      ? [(wand ? '24% increased Cast Speed' : '+36% to Cold Resistance') + lock(method === 'rescue')]
      : []),
  ].join('\n');
}
