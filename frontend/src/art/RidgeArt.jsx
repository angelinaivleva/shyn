import React, { useMemo } from 'react';

/** Deterministic PRNG (mulberry32). */
export function rng(seed) {
  let a = (Number(seed) || 0) * 2654435761 >>> 0;
  return function next() {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function resample(values, n) {
  const src = values.length ? values : [0, 1, 0];
  if (src.length === 1) return Array(n).fill(src[0]);
  const out = [];
  for (let i = 0; i < n; i += 1) {
    const x = (i / (n - 1)) * (src.length - 1);
    const i0 = Math.floor(x);
    const i1 = Math.min(src.length - 1, i0 + 1);
    const f = x - i0;
    out.push(src[i0] * (1 - f) + src[i1] * f);
  }
  return out;
}

const W = 400;
const H = 300;
const r1 = (n) => Math.round(n * 10) / 10;

/**
 * Builds the layered ridge composition. Pure + deterministic: same input -> same output.
 * Returns { layers: [{d, fill}], marker: {x, y} }
 */
export function buildRidges(profile = [], seed = 1) {
  const clean = (Array.isArray(profile) ? profile : []).map(Number).filter(Number.isFinite);
  const base = clean.length >= 2 ? clean : [1200, 1900, 2600, 2200, 3100, 2400, 1700];
  const min = Math.min(...base);
  const max = Math.max(...base);
  const span = max - min || 1;
  const norm = base.map((v) => (v - min) / span);
  const rand = rng(seed);

  const configs = [
    { fill: '#DEDCD6', top: 0.16, amp: 0.30, n: 9, shift: 0.33, flip: true },
    { fill: '#C4C2BB', top: 0.28, amp: 0.30, n: 13, shift: 0.61, flip: false },
    { fill: '#8C8B86', top: 0.42, amp: 0.26, n: 17, shift: 0.17, flip: true },
    { fill: '#0B0B0B', top: 0.40, amp: 0.42, n: 23, shift: 0, flip: false },
  ];

  let marker = { x: W / 2, y: H / 2 };
  const layers = configs.map((c, li) => {
    const isFront = li === configs.length - 1;
    let series = c.flip ? [...norm].reverse() : norm;
    if (c.shift) {
      const k = Math.floor(c.shift * series.length);
      series = [...series.slice(k), ...series.slice(0, k)];
    }
    const pts = resample(series, c.n).map((v, i, arr) => {
      const jitter = isFront ? (rand() - 0.5) * 0.06 : (rand() - 0.5) * 0.22;
      const x = (i / (arr.length - 1)) * W + (i > 0 && i < arr.length - 1 ? (rand() - 0.5) * (W / arr.length) * 0.5 : 0);
      const level = Math.max(0, Math.min(1, v + jitter));
      const y = H * (c.top + c.amp * (1 - level)) + (isFront ? H * 0.12 : 0);
      return [r1(x), r1(y)];
    });
    if (isFront) {
      let best = pts[0];
      pts.forEach((p) => { if (p[1] < best[1]) best = p; });
      marker = { x: best[0], y: best[1] };
    }
    const d = `M0 ${H} L${pts.map((p) => p.join(' ')).join(' L')} L${W} ${H} Z`;
    return { d, fill: c.fill };
  });
  return { layers, marker };
}

export function RidgeArt({ profile, seed = 1, title = 'Untitled', className = '', decorative = false }) {
  const { layers, marker } = useMemo(() => buildRidges(profile, seed), [JSON.stringify(profile ?? []), seed]);
  const a11y = decorative
    ? { 'aria-hidden': 'true' }
    : { role: 'img', 'aria-label': `Ridge composition for ${title}` };
  return (
    <svg
      className={`ridge-art ${className}`.trim()}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMax slice"
      xmlns="http://www.w3.org/2000/svg"
      data-seed={seed}
      {...a11y}
    >
      <rect width={W} height={H} fill="#F3F2EE" />
      {layers.map((l, i) => <path key={i} d={l.d} fill={l.fill} />)}
      <line x1={marker.x} y1={marker.y - 6} x2={marker.x} y2={Math.max(8, marker.y - 40)} stroke="#0B0B0B" strokeWidth="1" />
      <rect x={marker.x - 3} y={Math.max(8, marker.y - 40) - 3} width="6" height="6" fill="#FF4A1C" />
    </svg>
  );
}

export default RidgeArt;
