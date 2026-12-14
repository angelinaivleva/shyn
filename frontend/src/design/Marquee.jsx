import React from 'react';
import { formatAltitude } from './format.js';

const DEFAULT = [
  { name: 'Khan Tengri', altitude: 7010 },
  { name: 'Talgar', altitude: 4979 },
  { name: 'Belukha', altitude: 4506 },
  { name: 'Big Almaty Peak', altitude: 3680 },
  { name: 'Furmanov Peak', altitude: 3053 },
  { name: 'Kolsai Lakes', altitude: 2850 },
  { name: 'Shymbulak', altitude: 3200 },
];

function normalise(items) {
  return (items && items.length ? items : DEFAULT).map((it) => (typeof it === 'string'
    ? { name: it }
    : { name: it.name ?? it.title ?? '', altitude: it.altitude ?? it.maxAltitudeM }));
}

/** items: [{name, altitude}] | [string] */
export function Marquee({ items, label = 'Peaks on display' }) {
  const list = normalise(items);
  const track = (hidden) => (
    <div className="marquee__track" aria-hidden={hidden ? 'true' : undefined}>
      {list.map((it, i) => (
        <span className="marquee__item" key={i}>
          <b>{String(it.name).toUpperCase()}</b>
          {it.altitude != null && <span>{formatAltitude(it.altitude)}</span>}
          <span aria-hidden="true">/</span>
        </span>
      ))}
    </div>
  );
  return (
    <div className="marquee" role="region" aria-label={label}>
      {track(false)}
      {track(true)}
    </div>
  );
}
export default Marquee;
