import React from 'react';
import { Button } from './Button.jsx';

export function ErrorState({ title = 'Something went wrong', message, onRetry }) {
  return (
    <section className="error-state" role="alert">
      <span className="status-label">Error</span>
      <h2 className="error-state__title">{title}</h2>
      {message && <p>{message}</p>}
      {onRetry && <div className="row"><Button variant="ghost" onClick={onRetry}>Try again</Button></div>}
    </section>
  );
}
export default ErrorState;
