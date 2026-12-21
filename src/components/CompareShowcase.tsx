'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import type { CompareModel } from '@/lib/catalogue';
import styles from './CompareShowcase.module.css';

/**
 * "Why compare on TauraNesu" — the visitor picks two cars from the catalogue and
 * sees them side by side: specs from car_model_specs, plus the cheapest matching
 * active listing (price and photo) when one is in stock.
 */

const PRESETS: [string, string][] = [
  ['Toyota Hilux', 'Isuzu D-Max'],
  ['Toyota Land Cruiser', 'Land Rover Defender'],
  ['BMW X5', 'Audi Q7'],
  ['Mercedes-Benz GLC', 'BMW X3'],
  ['Volkswagen Polo', 'Toyota Vitz'],
  ['Toyota Corolla', 'Volkswagen Golf'],
];

type Better = 'high' | 'low' | null;
interface Row {
  key: string;
  label: string;
  a: number | string;
  b: number | string;
  text: [string, string];
  better: Better;
  /** 0-100 bar lengths (numeric rows with a winner rule only) */
  bars: [number, number] | null;
  win: 'a' | 'b' | null;
}

const full = (m: CompareModel) => `${m.make} ${m.name}`;

function buildRows(a: CompareModel, b: CompareModel): Row[] {
  const defs: {
    key: string;
    label: string;
    av: number | string | null;
    bv: number | string | null;
    fmt: (v: any) => string;
    better: Better;
  }[] = [
    {
      key: 'price',
      label: 'Price from',
      av: a.stock ? a.stock.fromPrice : null,
      bv: b.stock ? b.stock.fromPrice : null,
      fmt: v => `$${Number(v).toLocaleString('en-US')}`,
      better: 'low',
    },
    { key: 'fuel', label: 'Fuel economy', av: a.specs.fuelKml, bv: b.specs.fuelKml, fmt: v => `${v} km/l`, better: 'high' },
    { key: 'boot', label: 'Boot space', av: a.specs.bootLitres, bv: b.specs.bootLitres, fmt: v => `${v} L`, better: 'high' },
    { key: 'tow', label: 'Towing', av: a.specs.towingKg, bv: b.specs.towingKg, fmt: v => `${Number(v).toLocaleString('en-US')} kg`, better: 'high' },
    { key: 'seats', label: 'Seats', av: a.specs.seats, bv: b.specs.seats, fmt: v => `${v}`, better: null },
    { key: 'engine', label: 'Engine', av: a.specs.engineCc, bv: b.specs.engineCc, fmt: v => `${Number(v).toLocaleString('en-US')} cc`, better: null },
    { key: 'drive', label: 'Drive', av: a.specs.drivetrain, bv: b.specs.drivetrain, fmt: v => String(v).toUpperCase(), better: null },
  ];

  const rows: Row[] = [];
  for (const d of defs) {
    if (d.av === null || d.bv === null || d.av === 0 || d.bv === 0) continue;
    let win: 'a' | 'b' | null = null;
    let bars: [number, number] | null = null;
    if (typeof d.av === 'number' && typeof d.bv === 'number' && d.better) {
      if (d.av !== d.bv) {
        win = d.better === 'high' ? (d.av > d.bv ? 'a' : 'b') : d.av < d.bv ? 'a' : 'b';
      }
      if (d.better === 'high') {
        const max = Math.max(d.av, d.bv);
        bars = [(d.av / max) * 100, (d.bv / max) * 100];
      } else {
        const min = Math.min(d.av, d.bv);
        bars = [(min / d.av) * 100, (min / d.bv) * 100];
      }
    }
    rows.push({
      key: d.key,
      label: d.label,
      a: d.av,
      b: d.bv,
      text: [d.fmt(d.av), d.fmt(d.bv)],
      better: d.better,
      bars,
      win,
    });
  }
  return rows;
}

function buildVerdict(a: CompareModel, b: CompareModel, rows: Row[]): string {
  const parts: string[] = [];
  const get = (k: string) => rows.find(r => r.key === k);
  const who = (w: 'a' | 'b') => (w === 'a' ? a : b);

  const price = get('price');
  if (price?.win) {
    const diff = Math.abs(Number(price.a) - Number(price.b));
    parts.push(`${full(who(price.win))} is cheaper in stock by $${diff.toLocaleString('en-US')}`);
  }
  const fuel = get('fuel');
  if (fuel?.win) {
    const hi = Math.max(Number(fuel.a), Number(fuel.b));
    const lo = Math.min(Number(fuel.a), Number(fuel.b));
    parts.push(`${full(who(fuel.win))} goes further on a litre (${hi} vs ${lo} km/l)`);
  }
  const boot = get('boot');
  if (boot?.win) parts.push(`${full(who(boot.win))} has the bigger boot`);
  const tow = get('tow');
  if (tow?.win) parts.push(`${full(who(tow.win))} tows more`);

  if (parts.length === 0) return 'These two are very close on the numbers we have. Look at the individual cars in stock.';
  return parts.slice(0, 3).join('. ') + '.';
}

export default function CompareShowcase({ models }: { models: CompareModel[] }) {
  const byFull = useMemo(() => new Map(models.map(m => [full(m), m])), [models]);
  const makes = useMemo(() => Array.from(new Set(models.map(m => m.make))), [models]);

  const presets = useMemo(
    () =>
      PRESETS.filter(([x, y]) => byFull.has(x) && byFull.has(y)).map(
        ([x, y]) => [byFull.get(x)!, byFull.get(y)!] as [CompareModel, CompareModel],
      ),
    [byFull],
  );

  const first = presets[0] ?? [models[0], models[1]];
  const [aId, setAId] = useState<string>(first?.[0]?.id ?? '');
  const [bId, setBId] = useState<string>(first?.[1]?.id ?? '');

  if (models.length < 2) return null;

  const a = models.find(m => m.id === aId) ?? models[0];
  const b = models.find(m => m.id === bId) ?? models[1];
  const rows = buildRows(a, b);
  const verdict = buildVerdict(a, b, rows);

  const pickMake = (side: 'a' | 'b', make: string) => {
    const next = models.find(m => m.make === make);
    if (!next) return;
    if (side === 'a') setAId(next.id);
    else setBId(next.id);
  };

  const renderPicker = (side: 'a' | 'b', value: CompareModel) => (
    <div key={side} className={`${styles.picker} ${side === 'a' ? styles.pickA : styles.pickB}`}>
      <span className={styles.pickLabel}>{side === 'a' ? 'Car A' : 'Car B'}</span>
      <select
        className={styles.select}
        value={value.make}
        onChange={e => pickMake(side, e.target.value)}
        aria-label={`Car ${side.toUpperCase()} make`}
      >
        {makes.map(mk => (
          <option key={mk} value={mk}>{mk}</option>
        ))}
      </select>
      <select
        className={styles.select}
        value={value.id}
        onChange={e => (side === 'a' ? setAId(e.target.value) : setBId(e.target.value))}
        aria-label={`Car ${side.toUpperCase()} model`}
      >
        {models.filter(m => m.make === value.make).map(m => (
          <option key={m.id} value={m.id}>{m.name}</option>
        ))}
      </select>
    </div>
  );

  const renderCar = (m: CompareModel, side: 'a' | 'b') => (
    <div key={side} className={`${styles.car} ${side === 'a' ? styles.carA : styles.carB}`}>
      <div className={styles.photo}>
        {m.stock?.imageUrl ? (
          <img src={m.stock.imageUrl} alt={full(m)} className={styles.photoImg} />
        ) : (
          <span className={styles.noPhoto}>No photo yet</span>
        )}
      </div>
      <p className={styles.carName}>{full(m)}</p>
      {m.stock ? (
        <Link
          href={`/listings?make=${encodeURIComponent(m.make)}&q=${encodeURIComponent(m.name)}`}
          className={styles.stockLink}
        >
          {m.stock.count} in stock from ${m.stock.fromPrice.toLocaleString('en-US')}
        </Link>
      ) : (
        <span className={styles.noStock}>None in stock right now</span>
      )}
    </div>
  );

  // Re-keyed so the entrance animation replays whenever either car changes
  const animKey = `${a.id}-${b.id}`;

  return (
    <section className={styles.section} id="why-compare" aria-labelledby="why-compare-heading">
      <div className={styles.container}>
        <p className={styles.eyebrow}>Why compare on TauraNesu</p>
        <h2 id="why-compare-heading" className={styles.title}>
          Compare cars side by side, <span className={styles.accent}>before you visit a single yard.</span>
        </h2>
        <p className={styles.sub}>
          Pick any two cars. You get the numbers that matter next to a plain-language verdict, so you know which one fits your money and your roads.
        </p>

        <div className={styles.grid}>
          <div className={styles.panel}>
            <div className={styles.pickers}>
              {renderPicker('a', a)}
              {renderPicker('b', b)}
            </div>

            {presets.length > 0 && (
              <div className={styles.presets}>
                <span className={styles.presetsLabel}>Popular comparisons</span>
                <div className={styles.presetRow}>
                  {presets.map(([x, y]) => {
                    const on = x.id === a.id && y.id === b.id;
                    return (
                      <button
                        key={`${x.id}-${y.id}`}
                        type="button"
                        className={`${styles.chip} ${on ? styles.chipOn : ''}`}
                        onClick={() => {
                          setAId(x.id);
                          setBId(y.id);
                        }}
                      >
                        {full(x)} vs {full(y)}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div key={animKey} className={styles.stage}>
              {renderCar(a, 'a')}
              <span className={styles.vs}>VS</span>
              {renderCar(b, 'b')}
            </div>

            <div key={`${animKey}-rows`} className={styles.rows}>
              {a.id === b.id && <p className={styles.same}>Pick two different cars to compare.</p>}
              {rows.map((r, i) => (
                <div key={r.key} className={styles.row} style={{ animationDelay: `${0.9 + i * 0.35}s` }}>
                  <div className={`${styles.cell} ${styles.cellA} ${r.win === 'a' ? styles.win : ''}`}>
                    <span className={styles.val}>
                      {r.win === 'a' && <span className={styles.badge}>Better</span>}
                      {r.text[0]}
                    </span>
                    {r.bars && (
                      <span className={styles.bar}>
                        <span
                          className={styles.fill}
                          style={{ width: `${r.bars[0]}%`, animationDelay: `${1.0 + i * 0.35}s` }}
                        />
                      </span>
                    )}
                  </div>
                  <span className={styles.lab}>{r.label}</span>
                  <div className={`${styles.cell} ${styles.cellB} ${r.win === 'b' ? styles.win : ''}`}>
                    <span className={styles.val}>
                      {r.text[1]}
                      {r.win === 'b' && <span className={styles.badge}>Better</span>}
                    </span>
                    {r.bars && (
                      <span className={styles.bar}>
                        <span
                          className={styles.fill}
                          style={{ width: `${r.bars[1]}%`, animationDelay: `${1.0 + i * 0.35}s` }}
                        />
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div
              key={`${animKey}-verdict`}
              className={styles.verdict}
              style={{ animationDelay: `${0.9 + rows.length * 0.35 + 0.2}s` }}
            >
              <b className={styles.verdictLabel}>Our verdict</b>
              <p className={styles.verdictText}>{verdict}</p>
            </div>

            <p className={styles.note}>
              Specs are typical figures for each model, not for one specific car. Prices are the cheapest matching car currently listed.
            </p>
          </div>

          <div className={styles.points}>
            <div className={styles.point}>
              <h3 className={styles.pointTitle}>Reasons, not just rows</h3>
              <p className={styles.pointText}>We don&apos;t only list specs. Every comparison says what the numbers mean for daily driving and fuel bills.</p>
            </div>
            <div className={styles.point}>
              <h3 className={styles.pointTitle}>A clear verdict</h3>
              <p className={styles.pointText}>Each comparison ends with a plain-language summary of where one car beats the other.</p>
            </div>
            <div className={styles.point}>
              <h3 className={styles.pointTitle}>Real cars, real prices</h3>
              <p className={styles.pointText}>Photos and prices come from cars currently listed by verified dealers.</p>
            </div>
            <Link href="/listings" className={styles.cta}>Browse cars in stock</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
