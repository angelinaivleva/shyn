import React from 'react';

export function Loader({ label = 'Loading' }) {
  return (
    <div className="loader" role="status" aria-live="polite">
      <span className="loader__line" aria-hidden="true" />
      <span className="mono">{label}</span>
    </div>
  );
}
export default Loader;
