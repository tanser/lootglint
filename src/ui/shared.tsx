import { type ReactNode, useEffect, useState } from 'react';
import { type Item, judge } from '../core/item';
import type { Settings } from '../core/types';
import { DATA_INFO, TABLET_TYPES } from '../data/tablets';
import { type Key, t } from '../i18n';

/** 1.50 becomes 1.5, and a rounded zero never shows a minus sign. */
export const num = (n: number, digits = 2) => String(Number(n.toFixed(digits)) + 0);
export const signed = (n: number) => {
  const size = num(Math.abs(n));
  return size === '0' ? size : (n > 0 ? '+' : '\u2212') + size;
};

export type SorterProps = { s: Settings; set: (p: Partial<Settings>) => void };

export function Choice<T extends string>({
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

export function Range({
  id,
  label,
  value,
  shown,
  onChange,
  ...limits
}: {
  id: string;
  label: string;
  value: number;
  shown: string | number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="range" htmlFor={id}>
      <span>{label}</span>
      <input id={id} type="range" value={value} onChange={(e) => onChange(Number(e.target.value))} {...limits} />
      <output>{shown}</output>
    </label>
  );
}

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState<'idle' | 'ok' | 'fail'>('idle');
  useEffect(() => {
    if (state === 'idle') return;
    const id = setTimeout(() => setState('idle'), 2000);
    return () => clearTimeout(id);
  }, [state]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState('ok');
    } catch {
      setState('fail');
    }
  };
  return (
    <button type="button" aria-live="polite" onClick={copy}>
      {state === 'ok' ? t('copied') : state === 'fail' ? t('copyFailed') : label}
    </button>
  );
}

export function SourceLinks() {
  return DATA_INFO.sources.map((x, i) => (
    <span key={x.url}>
      {i > 0 && '; '}
      <a href={x.url} target="_blank" rel="noreferrer">
        {x.name}
      </a>
    </span>
  ));
}

/** Tablet = notched slab, waystone = round stone, so the kinds differ by shape as well as colour. */
export function Glyph({ item }: { item: Item }) {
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

export function VerdictView({ item, s, children }: { item: Item; s: Settings; children?: ReactNode }) {
  const verdict = judge(item, s);
  return (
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
      {children}
    </>
  );
}
