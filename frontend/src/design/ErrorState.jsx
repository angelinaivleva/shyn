import { useI18n } from '../i18n/index.jsx';
import React from 'react';
import { Button } from './Button.jsx';

export function ErrorState({ title, message, onRetry }) {
  const { t } = useI18n();
  return (
    <section className="error-state" role="alert">
      <span className="status-label">{t('design.error')}</span>
      <h2 className="error-state__title">{title ?? t('design.errorTitle')}</h2>
      {message && <p>{message}</p>}
      {onRetry && <div className="row"><Button variant="ghost" onClick={onRetry}>{t('common.tryAgain')}</Button></div>}
    </section>
  );
}
export default ErrorState;
