import { useEffect, useMemo, useState } from 'react';
import { ALL_STATS, ALL_TYPES, buildSearches, DEFAULTS, tierOf } from '../core/builder';
import { judge, parseItem } from '../core/item';
import { MAX_LENGTH, searchMatches } from '../core/regex';
import type { Goal, ItemKind, SearchString, Settings, TabletType, Tier } from '../core/types';
import { SAMPLE_TABLETS, SAMPLE_WAYSTONES } from '../data/samples';
import { DATA_INFO, TABLET_MODS, TABLET_TYPES } from '../data/tablets';
import { WAYSTONE_MODS, WAYSTONE_STATS } from '../data/waystones';
import { type Key, t } from '../i18n';
import { usePrices } from './prices';
import { clean, fromCode, load, type Saved, save, toCode } from './store';

const TIERS: Tier[] = ['high', 'check', 'low'];
const PREVIEW = import.meta.env.MODE === 'preview';

function Choice<T extends string>({
  label,
  name,
  value,
  options,
  onChange,
}: {
  label: string;
  name: string;
  value: T;
  options: { id: T; text: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <fieldset className="choice">
      <legend>{label}</legend>
      <div>
        {options.map((o) => (
          <label key={o.id}>
            <input
              type="radio"
              id={`${name}-${o.id}`}
              name={name}
              checked={value === o.id}
              onChange={() => onChange(o.id)}
            />
            <span>{o.text}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState<'idle' | 'ok' | 'fail'>('idle');
  useEffect(() => {
    if (state === 'idle') return;
    const id = setTimeout(() => setState('idle'), 2000);
    return () => clearTimeout(id);
  }, [state]);
  return (
    <button
      type="button"
      aria-live="polite"
      onClick={() => {
        try {
          navigator.clipboard.writeText(text).then(
            () => setState('ok'),
            () => setState('fail'),
          );
        } catch {
          setState('fail');
        }
      }}
    >
      {state === 'ok' ? t('copied') : state === 'fail' ? t('copyFailed') : label}
    </button>
  );
}

function Search({ s, active, onPick }: { s: SearchString; active: boolean; onPick: () => void }) {
  return (
    <li className={active ? 'active' : ''}>
      <button type="button" className="pick" aria-pressed={active} onClick={onPick}>
        {t(`search.${s.id}` as Key)}{' '}
        <small>
          {s.value.length}/{MAX_LENGTH}
        </small>
      </button>
      <code>{s.value}</code>
      {s.fits ? <CopyButton text={s.value} label={t('copy')} /> : <p className="warn">{t('search.tooLong')}</p>}
    </li>
  );
}

/** Tablet = notched slab, waystone = round stone, so the kinds differ by shape as well as colour. */
function Glyph({ raw }: { raw: string }) {
  const item = parseItem(raw)!;
  if (item.kind === 'waystone') {
    return (
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="20" cy="20" r="15" />
        <text x="20" y="25">
          {item.tier}
        </text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true">
      <path d="M9 5h16l6 6v24H9z" />
      <text x="20" y="26">
        {TABLET_TYPES[item.type!].name.slice(0, 2)}
      </text>
    </svg>
  );
}

export function App() {
  const [s, setS] = useState<Settings>(() => fromCode(location.hash) ?? clean(load('settings', DEFAULTS)));
  const [saved, setSaved] = useState<Saved[]>(() => load<Saved[]>('saved', []));
  const [name, setName] = useState('');
  const [text, setText] = useState(() => load('item', SAMPLE_TABLETS[0]!));
  const [picked, setPicked] = useState(0);
  const prices = usePrices();

  useEffect(() => save('settings', s), [s]);
  useEffect(() => save('saved', saved), [saved]);
  useEffect(() => save('item', text), [text]);

  const set = (p: Partial<Settings>) => {
    setS((old) => ({ ...old, ...p }));
    setPicked(0);
  };
  const searches = useMemo(() => buildSearches(s), [s]);
  const active = searches[Math.min(picked, searches.length - 1)];
  const stash = s.kind === 'tablet' ? SAMPLE_TABLETS : SAMPLE_WAYSTONES;
  const lit = stash.map((raw) => !!active && searchMatches(active.value, raw));
  const item = useMemo(() => parseItem(text), [text]);
  const verdict = item && judge(item, s);
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  return (
    <>
      <header>
        <h1>{t('title')}</h1>
        <p>{t('intro')}</p>
      </header>
      <main>
        <section className="controls">
          <Choice<ItemKind>
            label={t('kindLabel')}
            name="kind"
            value={s.kind}
            onChange={(kind) => set({ kind })}
            options={(['tablet', 'waystone'] as const).map((id) => ({ id, text: t(`kind.${id}`) }))}
          />
          <Choice<Goal>
            label={t('goalLabel')}
            name="goal"
            value={s.goal}
            onChange={(goal) => set({ goal })}
            options={(['sell', 'run', 'clean'] as const).map((id) => ({ id, text: t(`goal.${id}`) }))}
          />

          {s.kind === 'tablet' ? (
            <>
              <fieldset className="chips">
                <legend>{t('types')}</legend>
                <div>
                  {ALL_TYPES.map((id: TabletType) => (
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
                  <button
                    type="button"
                    className="quiet"
                    onClick={() => set({ types: s.types.length === ALL_TYPES.length ? [] : ALL_TYPES })}
                  >
                    {t(s.types.length === ALL_TYPES.length ? 'types.none' : 'types.all')}
                  </button>
                </div>
              </fieldset>
              {s.goal !== 'clean' && (
                <label className="range" htmlFor="uses">
                  <span>{t('uses')}</span>
                  <input
                    id="uses"
                    type="range"
                    min={0}
                    max={10}
                    value={s.minUses}
                    onChange={(e) => set({ minUses: Number(e.target.value) })}
                  />
                  <output>{s.minUses > 1 ? s.minUses : t('uses.any')}</output>
                </label>
              )}
            </>
          ) : (
            <>
              {s.goal !== 'clean' && (
                <label className="range" htmlFor="tier">
                  <span>{t('tier')}</span>
                  <input
                    id="tier"
                    type="range"
                    min={1}
                    max={16}
                    value={s.minTier}
                    onChange={(e) => set({ minTier: Number(e.target.value) })}
                  />
                  <output>{s.minTier}</output>
                </label>
              )}
              <h3>{t('stats')}</h3>
              <p className="hint">{t(`stats.${s.goal}`)}</p>
              {ALL_STATS.map((k) => (
                <label className="range" key={k} htmlFor={`stat-${k}`}>
                  <span>{WAYSTONE_STATS[k].label}</span>
                  <input
                    id={`stat-${k}`}
                    type="range"
                    min={0}
                    max={WAYSTONE_STATS[k].max}
                    step={WAYSTONE_STATS[k].step}
                    value={s.stats[k]}
                    onChange={(e) => set({ stats: { ...s.stats, [k]: Number(e.target.value) } })}
                  />
                  <output>{s.stats[k]}%</output>
                </label>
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
                    {m.text[0]}
                  </label>
                ))}
              </details>
            </>
          )}
        </section>

        <section className="result">
          <div className="head">
            <h2>{t('preview')}</h2>
            <strong>{t('preview.count', { n: lit.filter(Boolean).length, total: stash.length })}</strong>
          </div>
          <div className="stash">
            {stash.map((raw, i) => {
              const it = parseItem(raw)!;
              return (
                <button
                  type="button"
                  key={raw}
                  className={`${it.rarity.toLowerCase()}${lit[i] ? ' lit' : ''}`}
                  aria-label={`${it.name}, ${it.rarity}`}
                  onClick={() => {
                    setText(raw);
                    document.getElementById('check')?.scrollIntoView({ block: 'nearest' });
                  }}
                >
                  <Glyph raw={raw} />
                </button>
              );
            })}
          </div>
          <p className="hint">{t('preview.help')}</p>
          <h2>{t('search')}</h2>
          <p className="hint">{t('search.help')}</p>
          {searches.length ? (
            <ol className="searches">
              {searches.map((x, i) => (
                <Search key={x.value} s={x} active={x === active} onPick={() => setPicked(i)} />
              ))}
            </ol>
          ) : (
            <p className="warn">{t('search.empty')}</p>
          )}
        </section>
      </main>

      <section className="checker" id="check">
        <div>
          <h2>{t('check')}</h2>
          <p>{t('check.help')}</p>
          <textarea
            id="item"
            aria-label={t('check')}
            rows={9}
            spellCheck={false}
            value={text}
            placeholder={t('check.placeholder')}
            onChange={(e) => setText(e.target.value)}
          />
          <button type="button" onClick={() => setText('')}>
            {t('check.clear')}
          </button>
        </div>
        <div aria-live="polite">
          {verdict && item ? (
            <>
              <p className="verdict">{t(`verdict.${verdict.code}`)}</p>
              <ul>
                {verdict.reasons.map((r) => (
                  <li key={r.key + r.value}>
                    <b>{t(`reason.${r.key}` as Key)}</b>
                    {r.value && r.key !== 'uses' ? `: ${r.value.replace(/#/g, 'X')}` : ''}
                  </li>
                ))}
                {!verdict.reasons.length && verdict.code === 'low' && <li>{t('reason.none')}</li>}
              </ul>
              <a href="https://www.pathofexile.com/trade2" target="_blank" rel="noreferrer">
                {t('trade')}
              </a>
            </>
          ) : text.trim() ? (
            <p>{t('check.unknown')}</p>
          ) : null}
        </div>
      </section>

      <section className="lower">
        <div>
          <h2>{t('values')}</h2>
          <p>
            {t('values.help')}{' '}
            <a href={DATA_INFO.tierSource} target="_blank" rel="noreferrer">
              games.gg
            </a>
          </p>
          {(['any', ...ALL_TYPES] as const).map((type) => (
            <details key={type} open={type === 'ritual'}>
              <summary>{type === 'any' ? t('values.any') : TABLET_TYPES[type].name}</summary>
              {TABLET_MODS.filter((m) => m.type === type).map((m) => (
                <label className="mod" key={m.id} htmlFor={`mod-${m.id}`}>
                  <span>{m.text[0]!.replace(/#/g, 'X')}</span>
                  <select
                    id={`mod-${m.id}`}
                    className={tierOf(m, s.tiers)}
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
          <button type="button" onClick={() => set({ tiers: {} })}>
            {t('values.reset')}
          </button>
        </div>
        <div>
          <h2>{t('saved')}</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim()) return;
              setSaved([...saved.filter((x) => x.name !== name.trim()), { name: name.trim(), settings: s }]);
              setName('');
            }}
          >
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
          {saved.length ? (
            <ul className="saved">
              {saved.map((x) => (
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
            <p>{t('saved.empty')}</p>
          )}
          {!PREVIEW && <CopyButton text={`${location.origin}${location.pathname}#${toCode(s)}`} label={t('share')} />}
          <h2>{t('prices')}</h2>
          {prices ? (
            <>
              <p>{t('prices.updated', { league: prices.league })}</p>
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
            </>
          ) : (
            <p>{t('prices.off')}</p>
          )}
        </div>
      </section>

      <footer>
        <p>
          {t('footer.data', { date: DATA_INFO.checked })} {t('footer.untested')}
        </p>
        <p>{t('footer.legal')}</p>
      </footer>
    </>
  );
}
