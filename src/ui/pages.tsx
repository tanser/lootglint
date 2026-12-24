import { useMemo } from 'react';
import { buildSearches, DEFAULTS } from '../core/builder';
import { parseItem } from '../core/item';
import { searchMatches } from '../core/regex';
import type { Settings } from '../core/types';
import { CRAFT_INFO } from '../data/contracts';
import { SAMPLE_TABLETS, SAMPLE_WAYSTONES } from '../data/samples';
import { DATA_INFO } from '../data/tablets';
import { t } from '../i18n';
import { PLANNED, REPO, TOOLS } from '../tools';
import { Icon } from './icons';
import { Link } from './router';
import { Glyph, VerdictView } from './shared';

/** A real search over the sample stash, so the picture shows what the tool does. */
const heroSearch = buildSearches(DEFAULTS)[0]!.value;
const heroItems = [...SAMPLE_TABLETS, ...SAMPLE_TABLETS.slice(0, 4)].map((raw, i) => ({
  id: i,
  item: parseItem(raw)!,
  lit: searchMatches(heroSearch, raw),
}));

export function Home() {
  return (
    <>
      <section className="hero">
        <div>
          <h1 tabIndex={-1}>{t('home.title')}</h1>
          <p>{t('home.summary')}</p>
        </div>
        <div className="stash" aria-hidden="true">
          {heroItems.map((x) => (
            <span key={x.id} className={`${x.item.rarity.toLowerCase()}${x.lit ? ' lit' : ''}`}>
              <Glyph item={x.item} />
            </span>
          ))}
        </div>
      </section>
      <nav className="tools" aria-label={t('home.tools')}>
        {TOOLS.map((p) => (
          <Link key={p.id} to={p.id}>
            <Icon id={p.id} />
            <h2>{t(p.title)}</h2>
            <p>{t(p.summary)}</p>
          </Link>
        ))}
      </nav>
      <section className="planned">
        <div>
          <h2>{t('home.planned')}</h2>
          <p>{t('home.plannedHelp')}</p>
          <a href={`${REPO}/issues`} target="_blank" rel="noreferrer">
            {t('home.vote')}
          </a>
        </div>
        <ul>
          {PLANNED.map((k) => {
            const [name, ...rest] = t(k).split(': ');
            return (
              <li key={k}>
                <b>{name}</b> {rest.join(': ')}
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}

export function Check({ s, text, setText }: { s: Settings; text: string; setText: (v: string) => void }) {
  const item = useMemo(() => parseItem(text), [text]);
  return (
    <div className="checker">
      <div>
        <label htmlFor="item">{t('check.label')}</label>
        <p className="hint">{t('check.help')}</p>
        <textarea
          id="item"
          rows={14}
          spellCheck={false}
          value={text}
          placeholder={t('check.placeholder')}
          onChange={(e) => setText(e.target.value)}
        />
        <div className="row">
          <button type="button" className="second" onClick={() => setText(SAMPLE_TABLETS[0]!)}>
            {t('check.sample')}: {t('nav.short.tablets')}
          </button>
          <button type="button" className="second" onClick={() => setText(SAMPLE_WAYSTONES[0]!)}>
            {t('check.sample')}: {t('nav.short.waystones')}
          </button>
        </div>
      </div>
      <div className="answer" aria-live="polite">
        {item ? (
          <VerdictView item={item} s={s}>
            <a href="https://www.pathofexile.com/trade2" target="_blank" rel="noreferrer">
              {t('trade')}
            </a>
          </VerdictView>
        ) : (
          <p>{t(text.trim() ? 'check.unknown' : 'check.empty')}</p>
        )}
      </div>
    </div>
  );
}

export function About() {
  return (
    <div className="prose">
      <h2>{t('about.how')}</h2>
      <p>{t('about.how.text')}</p>
      <p>{t('untested')}</p>
      <h2>{t('about.craft')}</h2>
      <p>{t('about.craft.text', { date: CRAFT_INFO.checked, patch: CRAFT_INFO.patch })}</p>
      <p>
        <a href={CRAFT_INFO.priceSource} target="_blank" rel="noreferrer">
          {t('about.craft.link')}
        </a>
      </p>
      <h2>{t('about.data')}</h2>
      <p>{t('about.data.text', { date: DATA_INFO.checked })}</p>
      <p>
        <a href={DATA_INFO.tierSource} target="_blank" rel="noreferrer">
          {t('about.data.link')}
        </a>
      </p>
      <h2>{t('about.privacy')}</h2>
      <p>{t('about.privacy.text')}</p>
      <h2>{t('about.who')}</h2>
      <p>{t('about.who.text')}</p>
      <p>
        <a href={REPO} target="_blank" rel="noreferrer">
          {t('about.code')}
        </a>
      </p>
    </div>
  );
}
