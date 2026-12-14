import { useI18n } from '../i18n/index.jsx';
import React from 'react';

export function EmptyState({ title, message, action }) {
  const { t } = useI18n();
  return (
    <section className="empty-state">
      <span className="eyebrow">{t('design.emptyEyebrow')}</span>
      <h2 className="empty-state__title">{title ?? t('design.emptyTitle')}</h2>
      {message && <p className="lead">{message}</p>}
      {action && <div className="row">{action}</div>}
    </section>
  );
}
export default EmptyState;
