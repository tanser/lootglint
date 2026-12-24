import { type ReactNode, useEffect, useRef, useState } from 'react';
import * as craft from '../core/craft';
import type { Contract, CraftItem, Outcome, Run, Stage } from '../core/craftTypes';
import { type TradeQuery, tradeLink, tradeQuery } from '../core/trade';
import { CRAFT_INFO, CRAFT_ITEM_IDS, CRAFT_ITEMS, CRAFT_METHOD_IDS, CRAFT_METHODS } from '../data/contracts';
import { sampleItem, sampleRun } from '../data/sampleRun';
import { type Key, t } from '../i18n';
import { RunResults } from './RunResults';
import { Choice, num, Range, signed } from './shared';
import { cleanRun, load, save } from './store';

const STONES = 8;
const UNDO_LIMIT = 30;

const words = (item: CraftItem) => ({
  anchor: t(`craft.anchor.${item}`),
  has: t(`craft.has.${item}`),
  want: t(`craft.want.${item}`),
  mark: CRAFT_ITEMS[item].mark.name,
});
type Part = 'buy' | 'do' | 'hit' | 'miss' | 'materials' | '1' | '2' | '3' | '4';
const say = (c: Pick<Contract, 'item' | 'method'>, part: Part) =>
  t(`craft.${c.method}.${part}` as Key, words(c.item)).replace(/^./, (x) => x.toUpperCase());

function TradeLink({ query, children, className }: { query: TradeQuery; children: ReactNode; className?: string }) {
  const [href, setHref] = useState<string>();
  const key = JSON.stringify(query);
  useEffect(() => {
    let live = true;
    tradeLink(JSON.parse(key) as TradeQuery).then(
      (url) => live && setHref(url),
      () => live && setHref('https://pathofexile2.com/trade'),
    );
    return () => {
      live = false;
    };
  }, [key]);
  return (
    <a href={href} className={className} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

function Field(p: {
  id: string;
  label: string;
  help?: ReactNode;
  value: string;
  onChange: (v: string) => void;
  numeric?: boolean;
  placeholder?: string;
}) {
  return (
    <div className="field">
      <label htmlFor={p.id}>{p.label}</label>
      <input
        id={p.id}
        inputMode={p.numeric ? 'decimal' : undefined}
        autoComplete="off"
        placeholder={p.placeholder}
        value={p.value}
        aria-describedby={p.help ? `${p.id}-help` : undefined}
        onChange={(e) => p.onChange(e.target.value)}
      />
      {p.help && (
        <p className="hint" id={`${p.id}-help`}>
          {p.help}
        </p>
      )}
    </div>
  );
}

const Figures = ({ list }: { list: [label: Key, value: string][] }) => (
  <dl className="figures">
    {list.map(([label, value]) => (
      <div key={label}>
        <dt>{t(label)}</dt>
        <dd>{value}</dd>
      </div>
    ))}
  </dl>
);

function Purse({ run }: { run: Run }) {
  const { free, locked, total, limit } = craft.bankroll(run);
  const stones = Array.from({ length: STONES }, (_, i) => run.start + ((run.goal - run.start) * (i + 1)) / STONES);
  const next = stones.findIndex((s) => total < s - 1e-9);
  const over = total < 1 && !run.contracts.some((c) => c.stage !== 'done');
  return (
    <section className="purse" aria-label={t('craft.bankroll')}>
      <div className="head">
        <p>
          {t('craft.bankroll')}
          <strong>{t('craft.div', { n: num(total, 1) })}</strong>
        </p>
        <Figures
          list={[
            ['craft.free', num(free)],
            ['craft.locked', num(locked)],
            ['craft.limit', num(limit)],
            ['craft.goal', num(run.goal)],
          ]}
        />
      </div>
      <ol className="stones" aria-hidden="true">
        {stones.map((s, i) => (
          <li key={s} className={next < 0 || i < next ? 'lit' : i === next ? 'next' : undefined}>
            <svg viewBox="0 0 60 62" aria-hidden="true">
              <path d="M6 6h34l14 14v40H6z" />
              <path className="glint" d="M29 18l4 13 13 4-13 4-4 13-4-13-13-4 13-4z" />
            </svg>
            {num(s, 1)}
          </li>
        ))}
      </ol>
      {(next < 0 || over) && <p className="verdict">{t(next < 0 ? 'craft.won' : 'craft.over')}</p>}
    </section>
  );
}

const STEPS = ['pick', 'price', 'buy', 'craft', 'sell'] as const;
const Steps = ({ at }: { at: (typeof STEPS)[number] }) => (
  <ol className="steps" aria-label={t('craft.steps')}>
    {STEPS.map((s, i) => (
      <li key={s} className={i < STEPS.indexOf(at) ? 'past' : undefined} aria-current={s === at ? 'step' : undefined}>
        {t(`craft.step.${s}`)}
      </li>
    ))}
  </ol>
);

function DealView({ c, run }: { c: Contract; run: Run }) {
  const { missing, deal: d } = craft.evaluate(c, run);
  if (!d)
    return (
      <>
        <h3>{t('craft.missing')}</h3>
        {missing.map((m) => (
          <p key={m}>{t(`craft.missing.${m}`, { n: craft.MIN_PRICES })}</p>
        ))}
      </>
    );
  if (d.breakEven <= 0)
    return (
      <>
        <h3>{t('craft.skip')}</h3>
        <p>{t('craft.skip.text')}</p>
      </>
    );
  if (d.cap <= 0 && !d.ownPrice)
    return (
      <>
        <h3>{t('craft.tooBig')}</h3>
        <p>{t('craft.tooBig.text', { n: Math.ceil(d.needs), stake: run.stake })}</p>
      </>
    );
  const { results, ahead, badRun } = craft.spread(d);
  const half = craft.halfChance(d);
  const top = Math.max(...results.map((r) => r.chance));
  const percent = (n: number) => num(n * 100, 0);
  return (
    <>
      <h3>{t('craft.deal')}</h3>
      <Figures
        list={[
          ['craft.cap', d.cap > 0 ? t('craft.div', { n: num(d.cap) }) : '\u2013'],
          ['craft.breakEven', t('craft.div', { n: num(d.breakEven) })],
          ['craft.expected', t('craft.div', { n: signed(d.expected) })],
          ['craft.ifMiss', t('craft.div', { n: signed(d.miss - d.price - d.materials) })],
        ]}
      />
      {d.expected < 0 && <p className="warn">{t('craft.loses')}</p>}
      {d.overLimit && (
        <p className="warn">
          {t('craft.overLimit', { n: num(d.price + d.materials), limit: num(craft.bankroll(run).limit) })}
        </p>
      )}
      <svg className="odds" viewBox="0 0 110 40" preserveAspectRatio="none" role="img" aria-label={t('craft.spread')}>
        {results.map((r) => {
          const height = Math.max(0.4, (r.chance / top) * 40);
          return (
            <rect
              key={r.hits}
              className={r.profit <= 0 ? 'loss' : undefined}
              x={r.hits * 10 + 0.3}
              y={40 - height}
              width="9.4"
              height={height}
            />
          );
        })}
      </svg>
      <p className="axis">
        <span>{t('craft.hitsAxis', { n: 0, profit: signed(results[0]!.profit) })}</span>
        <span>{t('craft.hitsAxis', { n: 10, profit: signed(results[10]!.profit) })}</span>
      </p>
      <p>{t('craft.ahead', { n: percent(ahead), bad: signed(badRun) })}</p>
      {!CRAFT_METHODS[c.method].known && (
        <p>
          <b>{t('craft.half', { n: signed(half.expected), ahead: percent(craft.spread(half).ahead) })}</b>
        </p>
      )}
      <p className="hint">{t('craft.assume', { n: run.haircut })}</p>
    </>
  );
}

function Pick({ onPick }: { onPick: (item: CraftItem, method: Contract['method']) => void }) {
  const [item, setItem] = useState<CraftItem>('boots');
  return (
    <>
      <Choice
        label={t('craft.pick.item')}
        name="craft-item"
        value={item}
        options={CRAFT_ITEM_IDS.map((id) => ({ id, text: t(`craft.item.${id}`) }))}
        onChange={setItem}
      />
      <div className="cards">
        {CRAFT_METHOD_IDS.map((method) => {
          const { known, chance } = CRAFT_METHODS[method];
          const rows: [Key, string][] = [
            ['craft.card.buy', say({ item, method }, 'buy')],
            ['craft.card.do', say({ item, method }, 'do')],
            ['craft.card.miss', say({ item, method }, 'miss')],
            ['craft.card.chance', known ? t('craft.card.known', { n: chance }) : t('craft.card.guess')],
          ];
          return (
            <article key={method}>
              <h3>{t(`craft.${method}`)}</h3>
              <dl>
                {rows.map(([k, v]) => (
                  <div key={k}>
                    <dt>{t(k)}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
              <button type="button" onClick={() => onPick(item, method)}>
                {t('craft.pick.go')}
              </button>
            </article>
          );
        })}
      </div>
    </>
  );
}

type StepProps = {
  c: Contract;
  run: Run;
  /** Typing: saved, but not an undo step. */
  type: (patch: Partial<Contract>) => void;
  /** A step the player can undo. */
  act: (next: (run: Run) => Run) => void;
};

const Drop = ({ c, act }: Pick<StepProps, 'c' | 'act'>) => (
  <button type="button" className="quiet" onClick={() => act((r) => craft.drop(r, c.id))}>
    {t('craft.drop')}
  </button>
);

function PriceStep({ c, run, type, act }: StepProps) {
  const { known } = CRAFT_METHODS[c.method];
  const what = say(c, 'materials');
  const onFile = craft.newContract('', c.item, c.method).materials;
  return (
    <>
      <p>
        <b>{t('craft.isHit')}</b> {say(c, 'hit')} {t('craft.price.help')}
      </p>
      <div className="fields">
        <Field
          id="hit-prices"
          label={t('craft.hitPrices')}
          placeholder="6 6.5 7"
          value={c.hitPrices}
          onChange={(hitPrices) => type({ hitPrices })}
          help={<TradeLink query={tradeQuery(c, 'hit')}>{t('craft.openHit')}</TradeLink>}
        />
        <Field
          id="miss-prices"
          label={t('craft.missPrices')}
          placeholder="1.2 1.5"
          value={c.missPrices}
          onChange={(missPrices) => type({ missPrices })}
          help={<TradeLink query={tradeQuery(c, 'miss')}>{t('craft.openMiss')}</TradeLink>}
        />
        <Field
          id="materials"
          label={t('craft.materials')}
          numeric
          value={c.materials}
          onChange={(materials) => type({ materials })}
          help={t(onFile ? 'craft.materials.dated' : 'craft.materials.none', { what, date: CRAFT_INFO.checked })}
        />
        <div className="field">
          {known ? (
            <>
              <b>{t('craft.chance')}</b>
              <p className="hint">{t('craft.chance.known', { n: c.chance })}</p>
            </>
          ) : (
            <>
              <Range
                id="chance"
                label={t('craft.chance')}
                min={5}
                max={90}
                step={5}
                value={c.chance}
                shown={`${c.chance}%`}
                onChange={(chance) => type({ chance })}
              />
              <p className="hint">{t('craft.chance.guess')}</p>
            </>
          )}
        </div>
      </div>
      <div className="deal">
        <DealView c={c} run={run} />
      </div>
      <div className="row">
        <button
          type="button"
          className="go"
          disabled={!craft.evaluate(c, run).deal}
          onClick={() => act((r) => craft.edit(r, c.id, { stage: 'buy' }))}
        >
          {t('craft.toBuy')}
        </button>
        <Drop c={c} act={act} />
      </div>
    </>
  );
}

function ItemText(p: {
  id: string;
  label: string;
  help: string;
  value: string;
  onChange: (v: string) => void;
  sample: string;
  onSample: () => void;
}) {
  return (
    <div className="field">
      <label htmlFor={p.id}>{p.label}</label>
      <p className="hint" id={`${p.id}-help`}>
        {p.help}
      </p>
      <textarea
        id={p.id}
        rows={6}
        spellCheck={false}
        aria-describedby={`${p.id}-help`}
        value={p.value}
        onChange={(e) => p.onChange(e.target.value)}
      />
      <button type="button" className="quiet" onClick={p.onSample}>
        {p.sample}
      </button>
    </div>
  );
}

function BuyStep({ c, run, type, act }: StepProps) {
  const cap = craft.evaluate(c, run).deal?.cap ?? 0;
  return (
    <>
      <p>
        <b>{t('craft.look')}</b> {say(c, 'buy')}.
      </p>
      <div className="row">
        <TradeLink className="button go" query={tradeQuery(c, 'buy', cap)}>
          {cap > 0 ? t('craft.openBuyCap', { n: num(cap) }) : t('craft.openBuy')}
        </TradeLink>
        <button type="button" className="quiet" onClick={() => act((r) => craft.edit(r, c.id, { stage: 'price' }))}>
          {t('craft.back')}
        </button>
      </div>
      <div className="fields">
        <Field id="paid" label={t('craft.paid')} numeric value={c.price} onChange={(price) => type({ price })} />
        <ItemText
          id="before"
          label={t('craft.before')}
          help={t('craft.before.help')}
          value={c.before}
          onChange={(before) => type({ before })}
          sample={t('craft.sampleItem')}
          onSample={() => type({ before: sampleItem(c.item, c.method, false) })}
        />
      </div>
      <div className="deal">
        <DealView c={c} run={run} />
      </div>
      <div className="row">
        <button
          type="button"
          className="go"
          disabled={!craft.canBuy(c, run)}
          onClick={() => act((r) => craft.buy(r, c.id))}
        >
          {t('craft.bought')}
        </button>
        <Drop c={c} act={act} />
      </div>
    </>
  );
}

function CraftStep({ c, type, act }: StepProps) {
  const read = craft.readOutcome(c);
  const setAfter = (after: string, before = c.before) => {
    const outcome = craft.readOutcome({ ...c, before, after })?.outcome;
    type({ after, before, ...(outcome && { outcome }) });
  };
  return (
    <>
      <p>{t('craft.todo', { paid: num(c.bought!.paid), what: say(c, 'materials') })}</p>
      <ol className="todo">
        {(['1', '2', '3', '4'] as const).map((n) => (
          <li key={n}>{say(c, n)}</li>
        ))}
      </ol>
      <ItemText
        id="after"
        label={t('craft.after')}
        help={t('craft.after.help')}
        value={c.after}
        onChange={(v) => setAfter(v)}
        sample={t('craft.sampleHit')}
        onSample={() => setAfter(sampleItem(c.item, c.method, true), c.before || sampleItem(c.item, c.method, false))}
      />
      <div aria-live="polite">
        {read ? (
          <>
            <ul className="diff">
              {read.added.map((l) => (
                <li key={l.text} className="new">
                  <b>{t(l.locked ? 'craft.read.locked' : 'craft.read.new')}</b> {l.text}
                </li>
              ))}
              {read.gone.map((l) => (
                <li key={l}>
                  <b>{t('craft.read.gone')}</b> {l}
                </li>
              ))}
            </ul>
            <p>{t(`craft.read.${read.outcome}`)}</p>
          </>
        ) : (
          c.after.trim() && <p className="warn">{t('craft.read.none')}</p>
        )}
      </div>
      <p className="hint">
        {t('craft.isHit')} {say(c, 'hit')}
      </p>
      <Choice<Outcome | ''>
        label={t('craft.outcome')}
        name="outcome"
        value={c.outcome}
        options={[
          { id: 'hit', text: t('craft.hit') },
          { id: 'miss', text: t('craft.miss') },
        ]}
        onChange={(outcome) => type({ outcome })}
      />
      <button type="button" className="go" disabled={!c.outcome} onClick={() => act((r) => craft.finishCraft(r, c.id))}>
        {t('craft.list')}
      </button>
    </>
  );
}

function SellStep({ c, run, type, act }: StepProps) {
  const outcome = c.outcome as Outcome;
  const ask = outcome === 'hit' ? c.bought!.askHit : c.bought!.askMiss;
  const cost = num(craft.spentOn(c));
  return (
    <>
      <p>{t(`craft.sell.${outcome}`, { n: cost })}</p>
      <div className="deal">
        <Figures
          list={[
            ['craft.listAt', t('craft.div', { n: num(ask) })],
            ['craft.dropTo', t('craft.div', { n: num((ask * run.haircut) / 100) })],
            ['craft.even', t('craft.div', { n: cost })],
          ]}
        />
      </div>
      <div className="row">
        <TradeLink className="button second" query={tradeQuery(c, outcome)}>
          {t('craft.today')}
        </TradeLink>
      </div>
      <div className="fields">
        <Field
          id="sold"
          label={t('craft.sold')}
          numeric
          value={c.soldFor}
          onChange={(soldFor) => type({ soldFor })}
          help={t('craft.sell.wait')}
        />
      </div>
      <button
        type="button"
        className="go"
        disabled={craft.amount(c.soldFor) === null}
        onClick={() => act((r) => craft.sell(r, c.id))}
      >
        {t('craft.soldGo')}
      </button>
    </>
  );
}

const VIEWS: Record<Exclude<Stage, 'done'>, (p: StepProps) => ReactNode> = {
  price: PriceStep,
  buy: BuyStep,
  craft: CraftStep,
  sell: SellStep,
};

function RunSettings({ run, set, onFresh }: { run: Run; set: (p: Partial<Run>) => void; onFresh: () => void }) {
  const [sure, setSure] = useState(false);
  const [start, setStart] = useState(String(run.start));
  const [goal, setGoal] = useState(String(run.goal));
  const change = (nextStart: string, nextGoal: string) => {
    setStart(nextStart);
    setGoal(nextGoal);
    const [a, b] = [craft.amount(nextStart), craft.amount(nextGoal)];
    if (a && b && b > a) set({ start: a, goal: b });
  };
  const [a, b] = [craft.amount(start), craft.amount(goal)];
  return (
    <details>
      <summary>{t('craft.settings')}</summary>
      <div className="fields">
        <Field id="run-start" label={t('craft.set.start')} numeric value={start} onChange={(v) => change(v, goal)} />
        <Field id="run-goal" label={t('craft.set.goal')} numeric value={goal} onChange={(v) => change(start, v)} />
      </div>
      {!(a && b && b > a) && <p className="warn">{t('craft.set.order')}</p>}
      <Range
        id="run-stake"
        label={t('craft.set.stake')}
        min={5}
        max={50}
        step={5}
        value={run.stake}
        shown={`${run.stake}%`}
        onChange={(stake) => set({ stake })}
      />
      <Range
        id="run-haircut"
        label={t('craft.set.haircut')}
        min={60}
        max={100}
        step={5}
        value={run.haircut}
        shown={`${run.haircut}%`}
        onChange={(haircut) => set({ haircut })}
      />
      <p className="hint">{t('craft.set.note')}</p>
      {sure ? (
        <div className="row">
          <span>{t('craft.sure')}</span>
          <button
            type="button"
            className="go"
            onClick={() => {
              setSure(false);
              onFresh();
            }}
          >
            {t('craft.sureGo')}
          </button>
          <button type="button" className="quiet" onClick={() => setSure(false)}>
            {t('craft.keep')}
          </button>
        </div>
      ) : (
        <button type="button" className="second" onClick={() => setSure(true)}>
          {t('craft.fresh')}
        </button>
      )}
    </details>
  );
}

export function CraftRun() {
  const [run, setRun] = useState<Run>(() => cleanRun(load('run', null)) ?? sampleRun());
  const [past, setPast] = useState<Run[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  useEffect(() => save('run', run), [run]);

  const c = run.contracts.find((x) => x.id === run.open && x.stage !== 'done');
  const place = c ? `${c.id}/${c.stage}` : 'pick';
  // The button that was pressed is gone after a step, so move the focus to the new step.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the step changes
  useEffect(() => {
    if (moved.current) heading.current?.focus();
    moved.current = false;
  }, [place]);

  const act = (next: (run: Run) => Run) => {
    moved.current = true;
    setPast((p) => [...p.slice(1 - UNDO_LIMIT), run]);
    setRun(next(run));
  };
  const undo = () => {
    moved.current = true;
    setRun(past.at(-1)!);
    setPast(past.slice(0, -1));
  };
  const open = (id: string | null) => {
    moved.current = true;
    setRun({ ...run, open: id });
  };
  const fresh = () => act((r) => ({ ...r, sample: false, open: null, contracts: [] }));

  const View = c && VIEWS[c.stage as Exclude<Stage, 'done'>];
  const waiting = run.contracts.filter((x) => x.stage !== 'done');
  return (
    <>
      {run.sample && (
        <div className="sample">
          <span>{t('craft.sample')}</span>
          <button type="button" className="go" onClick={fresh}>
            {t('craft.sampleStart')}
          </button>
        </div>
      )}
      <Purse run={run} />
      {past.length > 0 && (
        <button type="button" className="quiet" onClick={undo}>
          {t('craft.undo')}
        </button>
      )}
      <div className="bench">
        <section>
          <Steps at={c ? (c.stage as Exclude<Stage, 'done'>) : 'pick'} />
          <h2 ref={heading} tabIndex={-1}>
            {c ? `${t(`craft.item.${c.item}`)}: ${t(`craft.${c.method}`)}` : t('craft.pick')}
          </h2>
          {c && View ? (
            <View key={place} c={c} run={run} type={(patch) => setRun(craft.edit(run, c.id, patch))} act={act} />
          ) : (
            <Pick onPick={(item, method) => act((r) => craft.start(r, crypto.randomUUID(), item, method))} />
          )}
        </section>
        <aside>
          <h2 className="small">{t('craft.open')}</h2>
          {!waiting.length && <p className="hint">{t('craft.open.none')}</p>}
          <ul className="waiting">
            {waiting.map((x) => (
              <li key={x.id}>
                <button type="button" aria-pressed={x === c} onClick={() => open(x.id)}>
                  {t(`craft.item.${x.item}`)}
                  <small>
                    {t(`craft.${x.method}`)}, {t(`craft.at.${x.stage as Exclude<Stage, 'done'>}`)}
                  </small>
                </button>
              </li>
            ))}
          </ul>
          {c && (
            <button type="button" className="second" onClick={() => open(null)}>
              {t('craft.new')}
            </button>
          )}
        </aside>
      </div>
      <RunResults run={run} />
      <RunSettings run={run} set={(p) => setRun({ ...run, ...p })} onFresh={fresh} />
    </>
  );
}
