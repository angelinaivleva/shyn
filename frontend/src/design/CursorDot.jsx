import React, { useEffect, useRef, useState } from 'react';

const INTERACTIVE = 'a, button, [role="button"], label, select, summary, input[type="submit"], input[type="checkbox"], input[type="radio"]';

function canUse() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return !window.matchMedia('(pointer: coarse)').matches
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    && window.matchMedia('(hover: hover)').matches;
}

export function CursorDot() {
  const [enabled] = useState(canUse);
  const ref = useRef(null);

  useEffect(() => {
    if (!enabled) return undefined;
    const el = ref.current;
    let raf = 0; let x = -100; let y = -100;
    const paint = () => { raf = 0; if (el) el.style.transform = `translate3d(${x}px, ${y}px, 0)`; };
    const onMove = (e) => {
      x = e.clientX; y = e.clientY;
      if (el) {
        el.dataset.visible = 'true';
        el.dataset.hover = e.target instanceof Element && e.target.closest(INTERACTIVE) ? 'true' : 'false';
      }
      if (!raf) raf = requestAnimationFrame(paint);
    };
    const onLeave = () => { if (el) el.dataset.visible = 'false'; };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [enabled]);

  if (!enabled) return null;
  return <div ref={ref} className="cursor-dot" aria-hidden="true" data-visible="false" data-hover="false" />;
}
export default CursorDot;
