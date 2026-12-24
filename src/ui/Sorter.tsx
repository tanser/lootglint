import { type FormEvent, useMemo, useState } from 'react';
import { ALL_STATS, ALL_TYPES, buildSearches, tierOf } from '../core/builder';
import { explain, type Trait } from '../core/explain';
import { parseItem } from '../core/item';
import { MAX_LENGTH, searchMatches } from '../core/regex';
import type { Goal, SearchString, Settings, Tier } from '../core/types';
import { SAMPLE_TABLETS, SAMPLE_WAYSTONES } from '../data/samples';
import { DATA_INFO, TABLET_MODS, TABLET_TYPES } from '../data/tablets';
import { WAYSTONE_MODS, WAYSTONE_STATS } from '../data/waystones';
import { type Key, t } from '../i18n';
import { SITE } from '../tools';
import { usePrices } from './prices';
import { go, PREVIEW } from './router';
import { Choice, CopyButton, Glyph, Range, type SorterProps, SourceLinks, VerdictView } from './shared';
import { clean, type Saved, toCode } from './store';

const GOALS: Goal[] = ['sell', 'run', 'clean'];
const TIERS: Tier[] = ['high', 'check', 'low'];
const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

function TabletControls({ s, set }: SorterProps) {
  const all = s.types.length === ALL_TYPES.length;
  return (
    <>
      <fieldset className="chips">
        <legend>{t('types')}</legend>
        <div>
          {ALL_TYPES.map((id) => (
            <label key={id}>
              <input
                type="checkbox"
                id={`type-${id}`}
                checked={s.types.includes(id)}
                onChange={() => set({ types: ALL_TYPES.filter((x) => toggle(s.types, id).includes(x)) })}
              />
              <span>{TABLET_TYPES[id].name}</span>
            </label>
          ))}
          <button type="button" className="quiet" onClick={() => set({ types: all ? [] : ALL_TYPES })}>
            {t(all ? 'types.none' : 'types.all')}
          </button>
        </div>
      </fieldset>
      {s.goal !== 'clean' && (
        <Range
          id="uses"
          label={t('uses')}
          min={0}
          max={10}
          value={s.minUses}
          shown={s.minUses > 1 ? s.minUses : t('uses.any')}
          onChange={(minUses) => set({ minUses })}
        />
      )}
    </>
  );
}

function WaystoneControls({ s, set }: SorterProps) {
  return (
    <>
      {s.goal !== 'clean' && (
        <Range
          id="tier"
          label={t('tier')}
          min={1}
          max={16}
          value={s.minTier}
          shown={s.minTier}
          onChange={(minTier) => set({ minTier })}
        />
      )}
      <h2 className="small">{t('stats')}</h2>
      <p className="hint">{t(`stats.${s.goal}`)}</p>
      {ALL_STATS.map((k) => (
        <Range
          key={k}
          id={`stat-${k}`}
          label={WAYSTONE_STATS[k].label}
          min={0}
          max={WAYSTONE_STATS[k].max}
          step={WAYSTONE_STATS[k].step}
          value={s.stats[k]}
          shown={`${s.stats[k]}%`}
          onChange={(v) => set({ stats: { ...s.stats, [k]: v } })}
        />
      ))}
      <details>
        <summary>
          {t('avoid')} ({s.avoid.length})
        </summary>
        <p className="hint">{t('avoid.help')}</p>
        {WAYSTONE_MODS.map((m) => (
          <label className="tick" key={m.id}>
            <input
              type="checkbox"
              id={`avoid-${m.id}`}
              checked={s.avoid.includes(m.id)}
              onChange={() => set({ avoid: toggle(s.avoid, m.id) })}
            />
            {m.text[0]!.replace(/#/g, 'X')}
          </label>
        ))}
      </details>
    </>
  );
}

function SearchCard({ x, active, onPick }: { x: SearchString; active: boolean; onPick: () => void }) {
  return (
    <li className={active ? 'active' : ''}>
      <button type="button" className="pick" aria-pressed={active} onClick={onPick}>
        {t(`search.${x.id}` as Key)}{' '}
        <small>
          {x.value.length}/{MAX_LENGTH}
        </small>
      </button>
      <code>{x.value}</code>
      {x.fits ? <CopyButton text={x.value} label={t('copy')} /> : <p className="warn">{t('search.tooLong')}</p>}
    </li>
  );
}

function TraitText({ x }: { x: Trait }) {
  if (x.kind !== 'mod') return <span>{t(`explain.${x.kind}`, { x: x.text })}</span>;
  return (
    <>
      <span>{x.text.replace(/#/g, 'X')}</span>
      {x.tier && (
        <small>
          {x.type === 'any' ? t('values.any') : TABLET_TYPES[x.type!].name}
          {', '}
          <b className={`level-${x.tier}`}>{t(`level.${x.tier}`)}</b>
        </small>
      )}
    </>
  );
}

function Explain({ x, s }: { x: SearchString; s: Settings }) {
  const parts = useMemo(() => explain(x.value, s), [x.value, s]);
  return (
    <aside className="explain" aria-live="polite">
      <h2>{t('explain')}</h2>
      <p className="picked">{t(`search.${x.id}` as Key)}</p>
      <p className="hint">
        {parts.length > 1 && `${t('explain.every')} `}
        {t('explain.help')}
      </p>
      <ol>
        {parts.map((p) => {
          const n = p.traits.length;
          return (
            <li key={p.code} className={p.negate ? 'not' : ''}>
              <h3>
                {p.negate
                  ? t(n > 1 ? 'explain.not' : 'explain.not1', { n })
                  : t(n > 1 ? 'explain.any' : 'explain.all', { n })}
              </h3>
              <ul>
                {p.traits.map((trait) => (
                  <li key={trait.kind + trait.text}>
                    <TraitText x={trait} />
                  </li>
                ))}
                {!n && <li>{t('explain.nothing')}</li>}
              </ul>
              <code>{p.code}</code>
            </li>
          );
        })}
      </ol>
    </aside>
  );
}

function ModValues({ s, set }: SorterProps) {
  return (
    <section>
      <h2>{t('values.open')}</h2>
      <p className="hint">
        {t('values.help')} <SourceLinks />
      </p>
      {(['any', ...ALL_TYPES] as const)
        .filter((type) => TABLET_MODS.some((m) => m.type === type))
        .map((type) => (
          <details key={type}>
            <summary>{type === 'any' ? t('values.any') : TABLET_TYPES[type].name}</summary>
            {TABLET_MODS.filter((m) => m.type === type).map((m) => (
              <label className="mod" key={m.id} htmlFor={`mod-${m.id}`}>
                <span>{m.text[0]!.replace(/#/g, 'X')}</span>
                <select
                  id={`mod-${m.id}`}
                  className={`level-${tierOf(m, s.tiers)}`}
                  value={tierOf(m, s.tiers)}
                  onChange={(e) => set({ tiers: { ...s.tiers, [m.id]: e.target.value as Tier } })}
                >
                  {TIERS.map((x) => (
                    <option key={x} value={x}>
                      {t(`level.${x}`)}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </details>
        ))}
      <button type="button" className="second" onClick={() => set({ tiers: {} })}>
        {t('values.reset')}
      </button>
    </section>
  );
}

function SavedSetups({ s, set, saved, setSaved }: SorterProps & { saved: Saved[]; setSaved: (v: Saved[]) => void }) {
  const [name, setName] = useState('');
  const add = (e: FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (!n) return;
    setSaved([...saved.filter((x) => x.name !== n), { name: n, settings: s }]);
    setName('');
  };
  const page = s.kind === 'tablet' ? 'tablets' : 'waystones';
  const mine = saved.filter((x) => clean(x.settings).kind === s.kind);
  return (
    <section>
      <h2>{t('saved')}</h2>
      <form onSubmit={add}>
        <input
          id="save-name"
          aria-label={t('saved.name')}
          placeholder={t('saved.name')}
          maxLength={40}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button type="submit">{t('saved.save')}</button>
      </form>
      {mine.length ? (
        <ul className="saved">
          {mine.map((x) => (
            <li key={x.name}>
              <button type="button" className="quiet" onClick={() => set(clean(x.settings))}>
                {x.name}
              </button>
              <button
                type="button"
                className="quiet"
                aria-label={`${t('saved.delete')} ${x.name}`}
                onClick={() => setSaved(saved.filter((y) => y !== x))}
              >
                {t('saved.delete')}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="hint">{t('saved.empty')}</p>
      )}
      {!PREVIEW && <CopyButton text={`${SITE}/${page}#${toCode(s)}`} label={t('share')} />}
    </section>
  );
}

function Prices() {
  const prices = usePrices();
  if (!prices) return null;
  return (
    <section>
      <h2>{t('prices')}</h2>
      <p className="hint">{t('prices.updated', { league: prices.league })}</p>
      <ul className="prices">
        {prices.lines.map((l) => (
          <li key={`${l.name}|${l.variant}`}>
            <span>
              {l.name}
              {l.variant ? ` (${l.variant})` : ''}
            </span>
            <b>
              {l.value.toLocaleString('en', { maximumFractionDigits: 2 })} {prices.currency}
            </b>
            <small>{t('prices.listings', { n: l.listings })}</small>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Sorter({
  s,
  set,
  saved,
  setSaved,
  onCheck,
}: SorterProps & { saved: Saved[]; setSaved: (v: Saved[]) => void; onCheck: (raw: string) => void }) {
  const [picked, setPicked] = useState(0);
  const [open, setOpen] = useState(0);
  const change: SorterProps['set'] = (p) => {
    set(p);
    setPicked(0);
  };
  const tablet = s.kind === 'tablet';
  const searches = useMemo(() => buildSearches(s), [s]);
  const active = searches[Math.min(picked, searches.length - 1)];
  const stash = useMemo(
    () => (tablet ? SAMPLE_TABLETS : SAMPLE_WAYSTONES).map((raw) => ({ raw, item: parseItem(raw)! })),
    [tablet],
  );
  const lit = stash.map((x) => !!active && searchMatches(active.value, x.raw));
  const current = stash[open] ?? stash[0]!;

  return (
    <>
      <div className="work">
        <div>
          <Choice<Goal>
            label={t('goalLabel')}
            name="goal"
            value={s.goal}
            onChange={(goal) => change({ goal })}
            options={GOALS.map((id) => ({ id, text: t(`goal.${id}`) }))}
          />
          {tablet ? <TabletControls s={s} set={change} /> : <WaystoneControls s={s} set={change} />}
        </div>
        <div>
          <h2>{t('search')}</h2>
          <p className="hint">{t('search.help')}</p>
          {searches.length ? (
            <ol className="searches">
              {searches.map((x, i) => (
                <SearchCard key={x.value} x={x} active={x === active} onPick={() => setPicked(i)} />
              ))}
            </ol>
          ) : (
            <p className="warn">{t('search.empty')}</p>
          )}
          {tablet && s.goal === 'sell' && (
            <p className="note">{t('prices.asked', { date: DATA_INFO.checked, patch: DATA_INFO.patch })}</p>
          )}
          <p className="note">{t('untested')}</p>
        </div>
        {active && <Explain x={active} s={s} />}
      </div>

      <section className="preview">
        <div>
          <div className="head">
            <h2>{t('preview')}</h2>
            <strong>{t('preview.count', { n: lit.filter(Boolean).length, total: stash.length })}</strong>
          </div>
          <div className="stash">
            {stash.map((x, i) => (
              <button
                type="button"
                key={x.raw}
                className={`${x.item.rarity.toLowerCase()}${lit[i] ? ' lit' : ''}`}
                aria-label={`${x.item.type ? `${TABLET_TYPES[x.item.type].name} tablet` : `Tier ${x.item.tier} waystone`}, ${x.item.rarity}${lit[i] ? `, ${t('preview.lit')}` : ''}`}
                aria-pressed={i === open}
                onClick={() => setOpen(i)}
              >
                <Glyph item={x.item} />
              </button>
            ))}
          </div>
          <p>{t('preview.help')}</p>
        </div>
        <div aria-live="polite">
          <VerdictView item={current.item} s={s}>
            <button
              type="button"
              onClick={() => {
                onCheck(current.raw);
                go('check');
              }}
            >
              {t('preview.full')}
            </button>
          </VerdictView>
        </div>
      </section>

      <div className="extras">
        {tablet && <ModValues s={s} set={change} />}
        <div>
          <SavedSetups s={s} set={change} saved={saved} setSaved={setSaved} />
          {tablet && <Prices />}
        </div>
      </div>
    </>
  );
}
