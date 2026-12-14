import React from 'react';

export function EmptyState({ title = 'Nothing on display', message, action }) {
  return (
    <section className="empty-state">
      <span className="eyebrow">Empty room</span>
      <h2 className="empty-state__title">{title}</h2>
      {message && <p className="lead">{message}</p>}
      {action && <div className="row">{action}</div>}
    </section>
  );
}
export default EmptyState;
