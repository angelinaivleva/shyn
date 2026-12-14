import React from 'react';
import { Button } from './Button.jsx';

export function ErrorFallback({ error, onReset }) {
  return (
    <main className="error-fallback" role="alert">
      <span className="status-label">Exhibit unavailable</span>
      <h1 className="page-title">The room<br />is closed</h1>
      <p className="lead">An unexpected error interrupted this page. You can try again or return to the collection.</p>
      <div className="row">
        {onReset && <Button onClick={onReset}>Try again</Button>}
        <a className="btn btn--ghost" href="/">Back to trips</a>
      </div>
      {error?.message && <pre>{String(error.message)}</pre>}
    </main>
  );
}
export default ErrorFallback;
