// Repo path: src/components/auth/PasswordLine.tsx

'use client';

import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { passwordStrength } from './strength';
import styles from './auth.module.css';

/**
 * A password field drawn as a single line.
 *   pull()  bends the line and holds it while the password is being checked
 *   fire()  snaps it back and throws the dots off the page (wrong / weak)
 *   relax() lets it down gently (the problem wasn't the password)
 *   ring()  curls it into a ring with a green tick (correct / strong)
 */
export type PasswordLineHandle = {
  pull: () => Promise<void>;
  fire: () => Promise<void>;
  relax: () => Promise<void>;
  ring: () => Promise<void>;
  reset: () => void;
};

type Props = {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete: 'current-password' | 'new-password';
  /** Colour the line red / amber / green as a new password gets stronger. */
  meter?: boolean;
  readOnly?: boolean;
  aside?: React.ReactNode;
  autoFocus?: boolean;
};

const NS = 'http://www.w3.org/2000/svg';
const W = 320;
const Y = 24;
const BEND = 40;
const RADIUS = 42;
const METER = ['', '#F87171', '#FBBF24', '#34D399'];

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const curve = (d: number) => `M2 ${Y}Q${W / 2} ${Y + 2 * d} ${W - 2} ${Y}`;

const PasswordLine = forwardRef<PasswordLineHandle, Props>(function PasswordLine(
  { id, label, value, onChange, autoComplete, meter, readOnly, aside, autoFocus },
  ref,
) {
  const [show, setShow] = useState(false);
  const [focused, setFocused] = useState(false);
  const lineRef = useRef<SVGPathElement>(null);
  const dotsRef = useRef<SVGGElement>(null);
  const tickRef = useRef<SVGGElement>(null);
  const bend = useRef(0);
  const frame = useRef(0);
  const firing = useRef(false);

  const animate = useCallback((ms: number, step: (k: number) => void) => {
    cancelAnimationFrame(frame.current);
    if (reducedMotion()) {
      step(1);
      return Promise.resolve();
    }
    return new Promise<void>(resolve => {
      let start = 0;
      const tick = (t: number) => {
        start = start || t;
        const k = Math.min(1, (t - start) / ms);
        step(k);
        if (k < 1) frame.current = requestAnimationFrame(tick);
        else resolve();
      };
      frame.current = requestAnimationFrame(tick);
    });
  }, []);

  /** Sit the dots (or letters) on the line, gathering into the middle as it bends. */
  const place = useCallback(() => {
    const items = Array.from(dotsRef.current?.children ?? []);
    const n = items.length;
    const d = bend.current;
    const gap = Math.min(14, 290 / Math.max(n, 1)) * (1 - 0.4 * Math.min(1, d / BEND));
    items.forEach((el, i) => {
      const x = W / 2 + (i - (n - 1) / 2) * gap;
      const t = (x - 2) / (W - 4);
      el.setAttribute('transform', `translate(${x} ${Y + 4 * t * (1 - t) * d - 9})`);
    });
  }, []);

  const draw = useCallback((d: number) => {
    bend.current = d;
    lineRef.current?.setAttribute('d', curve(d));
    place();
  }, [place]);

  // The dots are managed by hand so the animation can move them freely.
  useEffect(() => {
    const g = dotsRef.current;
    if (!g || firing.current) return;
    g.textContent = '';
    const r = Math.max(2.5, Math.min(5, 130 / Math.max(value.length, 1)));
    for (const ch of value) {
      const el = document.createElementNS(NS, show ? 'text' : 'circle');
      if (show) {
        el.textContent = ch;
        el.setAttribute('text-anchor', 'middle');
        el.setAttribute('y', '5');
        el.setAttribute('font-size', '15');
      } else {
        el.setAttribute('r', String(r));
      }
      el.setAttribute('fill', '#fff');
      g.appendChild(el);
    }
    place();
  }, [value, show, place]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const reset = useCallback(() => {
    cancelAnimationFrame(frame.current);
    firing.current = false;
    draw(0);
    lineRef.current?.removeAttribute('style');
    if (dotsRef.current) dotsRef.current.style.opacity = '1';
    if (tickRef.current) tickRef.current.style.opacity = '0';
  }, [draw]);

  useImperativeHandle(ref, () => ({
    reset,

    pull: () => animate(450, k => draw(BEND * (1 - Math.pow(1 - k, 3)))),

    relax: () => {
      const from = bend.current;
      return animate(250, k => draw(from * (1 - k)));
    },

    fire: async () => {
      const line = lineRef.current;
      const items = Array.from(dotsRef.current?.children ?? []);
      const stones = items.map((el, i) => {
        const [x, y] = (el.getAttribute('transform')?.match(/-?[\d.]+/g) ?? ['160', '15']).map(Number);
        return {
          el, x, y,
          vx: (i - (items.length - 1) / 2) * 30 + (Math.random() - 0.5) * 300,
          vy: -1100 - Math.random() * 600,
          spin: (Math.random() - 0.5) * 900,
        };
      });
      firing.current = true;
      if (line) line.style.stroke = '#F87171';

      if (!reducedMotion()) {
        await animate(900, k => {
          const s = k * 0.9;
          line?.setAttribute('d', curve(BEND * Math.exp(-6 * s) * Math.cos(36 * s)));
          stones.forEach(p => p.el.setAttribute(
            'transform',
            `translate(${p.x + p.vx * s} ${p.y + p.vy * s + 700 * s * s}) rotate(${p.spin * s})`,
          ));
        });
      }

      if (dotsRef.current) dotsRef.current.textContent = '';
      onChange('');
      reset();
    },

    ring: async () => {
      const line = lineRef.current;
      if (!line) return;
      const from = bend.current;
      const flat = W - 4;
      const round = 2 * Math.PI * RADIUS;

      await animate(700, k => {
        const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        const theta = Math.max(e * Math.PI * 2, 0.001);
        const radius = (flat + (round - flat) * e) / theta;
        const base = Y + (RADIUS + 4) * e;
        const sag = from * (1 - Math.min(1, e * 3));
        let d = '';
        for (let i = 0; i <= 80; i++) {
          const s = i / 80;
          const phi = (s - 0.5) * theta;
          const x = W / 2 + radius * Math.sin(phi);
          const y = base - radius * (1 - Math.cos(phi)) + 4 * s * (1 - s) * sag;
          d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
        }
        line.setAttribute('d', d);
        line.style.strokeWidth = String(2 + 3 * e);
        if (k > 0.5) line.style.stroke = '#059669';
        if (dotsRef.current) dotsRef.current.style.opacity = String(1 - Math.min(1, k * 3));
      });

      const tick = tickRef.current;
      const mark = tick?.querySelector('path');
      if (!tick || !mark) return;
      const len = mark.getTotalLength();
      mark.style.strokeDasharray = String(len);
      mark.style.strokeDashoffset = String(len);
      tick.style.opacity = '1';
      await animate(320, k => { mark.style.strokeDashoffset = String(len * (1 - k)); });
      await new Promise(resolve => setTimeout(resolve, 350));
    },
  }), [animate, draw, onChange, reset]);

  const stroke = meter && value
    ? METER[passwordStrength(value)]
    : focused || value ? '#FFCE1B' : '#64748B';

  return (
    <div className={styles.passwordField}>
      <div className={`${styles.labelRow} ${styles.fade}`}>
        <label className={styles.label} htmlFor={id}>{label}</label>
        <span className={styles.labelAside}>
          {aside}
          <button
            type="button"
            className={styles.textBtn}
            onClick={() => setShow(v => !v)}
            aria-pressed={show}
            aria-label={show ? 'Hide password' : 'Show password'}
          >
            {show ? 'Hide' : 'Show'}
          </button>
        </span>
      </div>

      <div className={styles.lineWrap}>
        <svg viewBox={`0 0 ${W} 40`} className={styles.lineSvg} aria-hidden="true" focusable="false">
          <path ref={lineRef} d={curve(0)} fill="none" stroke={stroke} strokeWidth={2} strokeLinecap="round" />
          <g ref={dotsRef} />
          <g ref={tickRef} style={{ opacity: 0 }}>
            <circle cx="160" cy="28" r="31" fill="#059669" />
            <path d="M145 29L156 40L176 18" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </svg>
        <input
          id={id}
          name={id}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={e => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className={styles.lineInput}
          autoComplete={autoComplete}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          readOnly={readOnly}
          autoFocus={autoFocus}
        />
      </div>
    </div>
  );
});

export default PasswordLine;
