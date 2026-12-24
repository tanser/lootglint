import { useEffect, useRef, useState } from 'react';
import { bankroll, profitOf, spentOn, summary } from '../core/craft';
import type { Contract, Run } from '../core/craftTypes';
import { t } from '../i18n';
import { CopyButton, num, signed } from './shared';

const HEIGHT = 230;
const PAD = { left: 34, right: 76, top: 14, bottom: 24 };

function Chart({ start, closed }: { start: number; closed: Contract[] }) {
  const svg = useRef<SVGSVGElement>(null);
  const [width, setWidth] = useState(700);
  useEffect(() => {
    if (!svg.current) return;
    const watch = new ResizeObserver(([entry]) => entry && setWidth(entry.contentRect.width || 700));
    watch.observe(svg.current);
    return () => watch.disconnect();
  }, []);

  const real = [start];
  const expected = [start];
  for (const c of closed) {
    real.push(real.at(-1)! + profitOf(c));
    expected.push(expected.at(-1)! + c.bought!.expected);
  }
  const all = [...real, ...expected];
  const low = Math.floor(Math.min(...all) - 1);
  const high = Math.ceil(Math.max(...all) + 1);
  const x = (i: number) => PAD.left + ((width - PAD.left - PAD.right) * i) / closed.length;
  const y = (v: number) => PAD.top + ((HEIGHT - PAD.top - PAD.bottom) * (high - v)) / (high - low);
  const line = (list: number[]) => list.map((v, i) => `${i ? 'L' : 'M'}${x(i)} ${y(v)}`).join('');
  // Keep the two labels apart when the lines end close together.
  let [realY, expectedY] = [y(real.at(-1)!), y(expected.at(-1)!)];
  if (Math.abs(realY - expectedY) < 18) {
    const middle = (realY + expectedY) / 2;
    const up = realY <= expectedY ? -9 : 9;
    [realY, expectedY] = [middle + up, middle - up];
  }
  const right = width - PAD.right;
  return (
    <svg ref={svg} className="chart" height={HEIGHT} role="img" aria-label={t('craft.chart')}>
      {[low, high].map((v) => (
        <g key={v}>
          <path className="grid" d={`M${PAD.left} ${y(v)}H${right}`} />
          <text x="0" y={y(v) + 5}>
            {v}
          </text>
        </g>
      ))}
      <path className="expected" d={line(expected)} />
      <path className="real" d={line(real)} />
      {real.map((v, i) => (
        <circle key={i === 0 ? 'start' : closed[i - 1]!.id} cx={x(i)} cy={y(v)} r="4.5" />
      ))}
      <text className="strong" x={right + 10} y={realY + 5}>
        {t('craft.real')}
      </text>
      <text x={right + 10} y={expectedY + 5}>
        {t('craft.col.expected')}
      </text>
      <text x={PAD.left} y={HEIGHT - 2}>
        {t('craft.start')}
      </text>
    </svg>
  );
}

export function RunResults({ run }: { run: Run }) {
  const s = summary(run);
  const count = s.closed.length;
  if (!count)
    return (
      <section className="results">
        <h2>{t('craft.results')}</h2>
        <p>{t('craft.results.none')}</p>
      </section>
    );
  return (
    <section className="results">
      <div className="head">
        <h2>{t(s.real >= 0 ? 'craft.up' : 'craft.down', { n: num(Math.abs(s.real)), count })}</h2>
        <CopyButton
          label={t('craft.copy')}
          text={t('craft.copyText', {
            start: num(run.start),
            now: num(bankroll(run).total, 1),
            count,
            hits: s.hits,
            expected: signed(s.expected),
            real: signed(s.real),
            best: signed(s.best),
            worst: signed(s.worst),
          })}
        />
      </div>
      <p>
        {t(s.luck >= 0 ? 'craft.lucky' : 'craft.unlucky', {
          expected: signed(s.expected),
          luck: num(Math.abs(s.luck)),
          hits: s.hits,
          count,
          eh: num(s.expectedHits, 1),
        })}
      </p>
      <Chart start={run.start} closed={s.closed} />
      <table>
        <thead>
          <tr>
            <th>{t('craft.col.contract')}</th>
            <th>{t('craft.col.result')}</th>
            <th className="wide">{t('craft.col.cost')}</th>
            <th className="wide">{t('craft.col.sold')}</th>
            <th className="wide">{t('craft.col.expected')}</th>
            <th>{t('craft.real')}</th>
          </tr>
        </thead>
        <tbody>
          {[...s.closed].reverse().map((c) => (
            <tr key={c.id}>
              <td>
                {t(`craft.item.${c.item}`)} <small>{t(`craft.${c.method}`)}</small>
              </td>
              <td>{t(c.outcome === 'hit' ? 'craft.hit' : 'craft.miss')}</td>
              <td className="wide">{num(spentOn(c))}</td>
              <td className="wide">{num(c.earned!)}</td>
              <td className="wide">{signed(c.bought!.expected)}</td>
              <td className={profitOf(c) < 0 ? 'loss' : undefined}>{signed(profitOf(c))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
