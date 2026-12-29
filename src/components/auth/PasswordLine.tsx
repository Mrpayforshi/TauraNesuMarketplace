// Repo path: src/components/auth/PasswordLine.tsx

'use client';

import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { screenReady } from '@/lib/warm-route';
import { passwordStrength } from './strength';
import styles from './auth.module.css';

/**
 * A password box whose dots perform while the password is checked.
 *   pull()  the dots lift out of the box and start doing tricks
 *   fire()  they drop back in, and the box shakes red (wrong / weak)
 *   relax() they drop back quietly (the problem wasn't the password)
 *   ring()  they keep going until the next screen is ready, then swirl into a green tick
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
  /** Colour the box red / amber / green as a new password gets stronger. */
  meter?: boolean;
  readOnly?: boolean;
  aside?: React.ReactNode;
  autoFocus?: boolean;
};

// Always the same number, so the show never gives away how long the password is.
const DOTS = 8;
const METER = ['', '#F87171', '#FBBF24', '#34D399'];
const LIFT_MS = 350;
const MIN_DANCE_MS = 1100;
const TRICK_MS = 1100;

type Point = { x: number; y: number };

const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Where dot i wants to be, t milliseconds into the dance. */
function trick(i: number, t: number): Point {
  const which = Math.floor(t / TRICK_MS) % 3;
  const k = (t % TRICK_MS) / TRICK_MS;
  const x = (i - (DOTS - 1) / 2) * 18;

  // 1. Mexican wave.
  if (which === 0) {
    return { x, y: -22 * Math.max(0, Math.sin(k * Math.PI * 3 - i * 0.55)) };
  }
  // 2. Spinning circle.
  if (which === 1) {
    const a = (i / DOTS) * Math.PI * 2 + k * Math.PI * 2;
    return { x: 28 * Math.cos(a), y: 28 * Math.sin(a) };
  }
  // 3. Leapfrog: each dot jumps across to its mirror spot, half over, half under.
  const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  const side = i < DOTS / 2 ? -1 : 1;
  return { x: x * (1 - 2 * e), y: side * Math.sin(e * Math.PI) * (12 + Math.abs(x) * 0.3) };
}

const PasswordLine = forwardRef<PasswordLineHandle, Props>(function PasswordLine(
  { id, label, value, onChange, autoComplete, meter, readOnly, aside, autoFocus },
  ref,
) {
  const [show, setShow] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dotsRef = useRef<SVGGElement>(null);
  const discRef = useRef<SVGGElement>(null);
  const tickRef = useRef<SVGPathElement>(null);
  const spots = useRef<Point[]>([]);
  const frame = useRef(0);
  const liftedAt = useRef(0);

  const dots = () => Array.from(dotsRef.current?.children ?? []) as SVGCircleElement[];

  const put = useCallback((i: number, p: Point) => {
    spots.current[i] = p;
    dots()[i]?.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
  }, []);

  /** Where the dots sit inside the box, before lifting off. */
  const home = useCallback((i: number): Point => {
    const width = wrapRef.current?.clientWidth ?? 300;
    return { x: -width / 2 + 18 + i * 10, y: 0 };
  }, []);

  const run = useCallback((ms: number, step: (k: number) => void) => {
    cancelAnimationFrame(frame.current);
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

  const reset = useCallback(() => {
    cancelAnimationFrame(frame.current);
    liftedAt.current = 0;
    wrapRef.current?.removeAttribute('data-out');
    wrapRef.current?.classList.remove(styles.wrong, styles.shake);
    if (dotsRef.current) dotsRef.current.style.opacity = '0';
    if (discRef.current) discRef.current.style.opacity = '0';
  }, []);

  /** Bring the dots back into the box and show the box again. */
  const land = useCallback(async () => {
    if (!liftedAt.current) return;
    const from = spots.current.map(p => ({ ...p }));
    await run(280, k => {
      from.forEach((p, i) => {
        const h = home(i);
        put(i, { x: p.x + (h.x - p.x) * k, y: p.y + (h.y - p.y) * k });
      });
    });
    reset();
  }, [home, put, reset, run]);

  useImperativeHandle(ref, () => ({
    reset,
    relax: land,

    pull: async () => {
      reset();
      if (reducedMotion() || !dotsRef.current) return;
      liftedAt.current = performance.now();
      wrapRef.current?.setAttribute('data-out', '');
      dotsRef.current.style.opacity = '1';
      dots().forEach((el, i) => {
        el.style.fill = 'var(--blue)';
        put(i, home(i));
      });

      let start = 0;
      const dance = (t: number) => {
        start = start || t;
        dots().forEach((_, i) => {
          // Ease towards the target, so one trick flows into the next.
          const to = trick(i, t - start);
          const now = spots.current[i];
          put(i, { x: now.x + (to.x - now.x) * 0.2, y: now.y + (to.y - now.y) * 0.2 });
        });
        frame.current = requestAnimationFrame(dance);
      };
      frame.current = requestAnimationFrame(dance);
      await sleep(LIFT_MS);
    },

    fire: async () => {
      await land();
      const wrap = wrapRef.current;
      if (!wrap) return;
      wrap.classList.add(styles.wrong, styles.shake);
      // Selected, so typing again replaces it.
      inputRef.current?.focus();
      inputRef.current?.select();
      await sleep(420);
      wrap.classList.remove(styles.shake);
    },

    ring: async () => {
      const disc = discRef.current;
      const mark = tickRef.current;
      if (!disc || !mark) return;
      const moving = !reducedMotion() && liftedAt.current > 0;

      if (moving) {
        const left = MIN_DANCE_MS - (performance.now() - liftedAt.current);
        await Promise.all([sleep(Math.max(0, left)), screenReady()]);

        const from = spots.current.map(p => ({ ...p }));
        dots().forEach(el => { el.style.fill = '#059669'; });
        await run(520, k => {
          from.forEach((p, i) => {
            const a = (i / DOTS) * Math.PI * 2 + k * Math.PI * 2.5;
            const radius = 30 * (1 - Math.pow(k, 3));
            const join = Math.min(1, k * 2.5);
            put(i, {
              x: p.x + (radius * Math.cos(a) - p.x) * join,
              y: p.y + (radius * Math.sin(a) - p.y) * join,
            });
          });
        });
      }

      wrapRef.current?.setAttribute('data-out', '');
      const len = mark.getTotalLength();
      mark.style.strokeDasharray = String(len);
      mark.style.strokeDashoffset = String(len);
      disc.style.opacity = '1';
      if (dotsRef.current) dotsRef.current.style.opacity = '0';
      if (moving) {
        await run(200, k => disc.setAttribute('transform', `scale(${0.3 + 0.7 * k})`));
        await run(220, k => { mark.style.strokeDashoffset = String(len * (1 - k)); });
        await sleep(150);
      } else {
        disc.setAttribute('transform', 'scale(1)');
        mark.style.strokeDashoffset = '0';
      }
    },
  }), [home, land, put, reset, run]);

  // Typing again clears the red.
  useEffect(() => { if (value) wrapRef.current?.classList.remove(styles.wrong); }, [value]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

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

      <div ref={wrapRef} className={styles.boxWrap}>
        <input
          ref={inputRef}
          id={id}
          name={id}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={e => onChange(e.target.value)}
          className={`${styles.input} ${styles.passInput}`}
          style={meter && value ? { borderColor: METER[passwordStrength(value)] } : undefined}
          autoComplete={autoComplete}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          readOnly={readOnly}
          autoFocus={autoFocus}
        />
        <svg className={styles.stage} aria-hidden="true" focusable="false">
          <g ref={dotsRef} style={{ opacity: 0 }}>
            {Array.from({ length: DOTS }, (_, i) => <circle key={i} r="5" />)}
          </g>
          <g ref={discRef} style={{ opacity: 0 }}>
            <circle r="31" fill="#059669" />
            <path ref={tickRef} d="M-15 1L-4 12L16 -10" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </svg>
      </div>
    </div>
  );
});

export default PasswordLine;
