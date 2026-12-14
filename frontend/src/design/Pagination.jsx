import React from 'react';
import { Button } from './Button.jsx';

function pageList(page, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i);
  const set = new Set([0, total - 1, page - 1, page, page + 1]);
  const arr = [...set].filter((p) => p >= 0 && p < total).sort((a, b) => a - b);
  const out = [];
  arr.forEach((p, i) => { if (i && p - arr[i - 1] > 1) out.push(`gap-${p}`); out.push(p); });
  return out;
}

/** 0-based page */
export function Pagination({ page = 0, totalPages = 0, onChange }) {
  if (!totalPages || totalPages <= 1) return null;
  return (
    <nav className="pagination" aria-label="Pagination">
      <Button variant="ghost" onClick={() => onChange?.(page - 1)} disabled={page <= 0}>Prev</Button>
      <div className="pagination__pages">
        {pageList(page, totalPages).map((p) => (typeof p === 'string'
          ? <span key={p} className="mono" aria-hidden="true" style={{ alignSelf: 'center' }}>…</span>
          : (
            <button
              key={p}
              type="button"
              className="pagination__page"
              aria-current={p === page ? 'page' : undefined}
              aria-label={`Page ${p + 1}`}
              onClick={() => p !== page && onChange?.(p)}
            >{String(p + 1).padStart(2, '0')}</button>
          )))}
      </div>
      <span className="mono muted sr-only">Page {page + 1} of {totalPages}</span>
      <Button variant="ghost" onClick={() => onChange?.(page + 1)} disabled={page >= totalPages - 1}>Next</Button>
    </nav>
  );
}
export default Pagination;
