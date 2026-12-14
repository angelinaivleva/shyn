import { getLang, translate } from '../i18n/index.jsx';
import React, { useId, useMemo } from 'react';
import { groupDigits } from './format.js';

export function ElevationLine({ profile = [], height = 120, label = 'Elevation profile' }) {
  const clipId = useId().replace(/:/g, '');
  const W = 600;
  const pad = { l: 0, r: 0, t: 16, b: 22 };
  const data = useMemo(() => (Array.isArray(profile) ? profile.map(Number).filter(Number.isFinite) : []), [profile]);
  if (data.length < 2) {
    return <p className="mono muted">{translate(getLang(), 'design.noElevation')}</p>;
  }
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const ih = height - pad.t - pad.b;
  const pts = data.map((v, i) => [
    pad.l + (i / (data.length - 1)) * (W - pad.l - pad.r),
    pad.t + ih * (1 - (v - min) / span),
  ]);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  const maxIdx = data.indexOf(max);
  const [mx, my] = pts[maxIdx];
  const desc = `${label}: from ${groupDigits(data[0])} m to ${groupDigits(data[data.length - 1])} m, minimum ${groupDigits(min)} m, maximum ${groupDigits(max)} m.`;
  return (
    <svg className="elevation-line" viewBox={`0 0 ${W} ${height}`} role="img" aria-label={desc} preserveAspectRatio="none" style={{ height }}>
      <line x1="0" x2={W} y1={pad.t} y2={pad.t} stroke="#D8D6D0" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      <line x1="0" x2={W} y1={pad.t + ih} y2={pad.t + ih} stroke="#0B0B0B" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      {pts.map((p, i) => (
        <line key={i} x1={p[0]} x2={p[0]} y1={pad.t + ih} y2={pad.t + ih + 4} stroke="#8C8B86" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      ))}
      <path id={clipId} d={d} fill="none" stroke="#0B0B0B" strokeWidth="1.25" vectorEffect="non-scaling-stroke" strokeLinejoin="miter" />
      <line x1={mx} x2={mx} y1={my} y2={pad.t + ih} stroke="#0B0B0B" strokeWidth="1" strokeDasharray="2 3" vectorEffect="non-scaling-stroke" />
      <text x="2" y={pad.t - 5} aria-hidden="true">MAX {groupDigits(max)} M</text>
      <text x="2" y={height - 4} aria-hidden="true">MIN {groupDigits(min)} M</text>
      <text x={W - 2} y={height - 4} textAnchor="end" aria-hidden="true">{data.length} PTS</text>
    </svg>
  );
}
export default ElevationLine;
