import React from 'react';

/** Static low-poly SVG mountain; used for reduced motion / no WebGL / Suspense fallback. No three.js import. */
export function HeroFallback({ label = 'Low-poly mountain sculpture on a gallery plinth' }) {
  return (
    <svg viewBox="0 0 600 440" role="img" aria-label={label} className="hero-fallback" preserveAspectRatio="xMidYMid meet" style={{ width: '100%', height: '100%' }}>
      <rect width="600" height="440" fill="#F3F2EE" />
      <g stroke="#0B0B0B" strokeWidth="1" strokeLinejoin="miter">
        <polygon points="300,60 210,200 270,215" fill="#E4E2DC" />
        <polygon points="300,60 270,215 350,205" fill="#C9C7C0" />
        <polygon points="300,60 350,205 395,170" fill="#9C9B95" />
        <polygon points="210,200 120,330 240,320" fill="#D9D7D0" />
        <polygon points="210,200 240,320 270,215" fill="#ECEAE4" />
        <polygon points="270,215 240,320 330,330" fill="#C2C0B9" />
        <polygon points="270,215 330,330 350,205" fill="#B0AEA7" />
        <polygon points="350,205 330,330 430,320" fill="#8C8B86" />
        <polygon points="350,205 430,320 395,170" fill="#6E6D69" />
        <polygon points="395,170 430,320 490,330" fill="#3A3A38" />
        <polygon points="120,330 240,320 300,350 160,352" fill="#CFCDC7" />
        <polygon points="240,320 330,330 300,350" fill="#B8B6AF" />
        <polygon points="330,330 430,320 490,330 440,352 300,350" fill="#5E5D59" />
      </g>
      <rect x="140" y="352" width="320" height="28" fill="#0B0B0B" />
      <line x1="40" x2="560" y1="380" y2="380" stroke="#D8D6D0" />
      <rect x="297" y="54" width="6" height="6" fill="#FF4A1C" />
      <text x="40" y="412" fontFamily="JetBrains Mono, monospace" fontSize="10" letterSpacing="1.4" fill="#8C8B86">EXHIBIT 00 — THE MOUNTAIN, MATTE POLYGON, 1:20000</text>
    </svg>
  );
}
export default HeroFallback;
