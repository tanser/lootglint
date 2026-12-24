import { useEffect, useRef, useState } from 'react';
import { version } from '../../package.json';
import { DEFAULTS } from '../core/builder';
import type { Settings } from '../core/types';
import { t } from '../i18n';
import { PAGES, REPO, TOOLS } from '../tools';
import { CraftRun } from './CraftRun';
import { Icon, Logo } from './icons';
import { About, Check, Home } from './pages';
import { Link, usePage } from './router';
import { Sorter } from './Sorter';
import { clean, fromCode, load, type Saved, save } from './store';

const Footer = () => (
  <footer>
    <p>
      {t('footer.credit')} <Link to="about">{t('nav.about')}</Link>{' '}
      <a href={REPO} target="_blank" rel="noreferrer">
        {t('nav.github')}
      </a>{' '}
      <a href={`${REPO}/releases/tag/v${version}`} target="_blank" rel="noreferrer">
        {t('footer.version', { version })}
      </a>
    </p>
    <p>{t('footer.legal')}</p>
  </footer>
);

export function App() {
  const page = usePage();
  const [s, setS] = useState<Settings>(() => fromCode(location.hash) ?? clean(load('settings', DEFAULTS)));
  const [saved, setSaved] = useState<Saved[]>(() => load<Saved[]>('saved', []));
  const [text, setText] = useState(() => load('item', ''));
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);

  useEffect(() => save('settings', s), [s]);
  useEffect(() => save('saved', saved), [saved]);
  useEffect(() => save('item', text), [text]);

  const info = PAGES.find((p) => p.id === page);
  const title = info ? t(info.title) : t('notFound.title');
  useEffect(() => {
    document.title = info?.id === 'about' ? title : `${title} | ${t('site.name')}`;
    // After a move, start at the top and tell screen readers where they are.
    if (first.current) first.current = false;
    else {
      scrollTo(0, 0);
      main.current?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
    }
  }, [info, title]);

  const skip = (
    <button type="button" className="skip" onClick={() => main.current?.querySelector<HTMLElement>('h1')?.focus()}>
      {t('nav.skip')}
    </button>
  );
  const brand = (
    <Link to="home" className="brand" aria-label={t('nav.home')}>
      <Logo />
      <span>{t('site.name')}</span>
    </Link>
  );
  const aside = (
    <>
      <Link to="about" aria-current={page === 'about' ? 'page' : undefined}>
        {t('nav.about')}
      </Link>
      <a href={REPO} target="_blank" rel="noreferrer">
        {t('nav.github')}
      </a>
    </>
  );

  if (page === 'home') {
    return (
      <div className="home">
        {skip}
        <header>
          {brand}
          <div>{aside}</div>
        </header>
        <main ref={main} id="main">
          <Home />
        </main>
        <Footer />
      </div>
    );
  }

  const kind = page === 'waystones' ? 'waystone' : 'tablet';
  return (
    <div className="shell">
      {skip}
      <header className="rail">
        {brand}
        <nav aria-label={t('nav.label')}>
          <Link to="home" className="only-small">
            <Icon id="home" />
            {t('nav.short.home')}
          </Link>
          {TOOLS.map((p) => (
            <Link key={p.id} to={p.id} aria-current={page === p.id ? 'page' : undefined}>
              <Icon id={p.id} />
              {t(`nav.short.${p.id as 'tablets' | 'waystones' | 'check' | 'craft'}`)}
            </Link>
          ))}
        </nav>
        <div className="aside">{aside}</div>
      </header>
      <div className="content">
        <main ref={main} id="main">
          <h1 tabIndex={-1}>{title}</h1>
          <p className="lead">{t(info ? info.summary : 'notFound.text')}</p>
          {(page === 'tablets' || page === 'waystones') && (
            <Sorter
              key={kind}
              s={{ ...s, kind }}
              set={(p) => setS((old) => ({ ...old, kind, ...p }))}
              saved={saved}
              setSaved={setSaved}
              onCheck={setText}
            />
          )}
          {page === 'check' && <Check s={s} text={text} setText={setText} />}
          {page === 'craft' && <CraftRun />}
          {page === 'about' && <About />}
          {!page && <Link to="home">{t('nav.home')}</Link>}
        </main>
        <Footer />
      </div>
    </div>
  );
}
