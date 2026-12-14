import { useI18n } from '../i18n/index.jsx';
import React from 'react';
import { Button } from './Button.jsx';

export function ErrorFallback({ error, onReset }) {
  const { t } = useI18n();
  return (
    <main className="error-fallback" role="alert">
      <span className="status-label">{t('design.fallbackLabel')}</span>
      <h1 className="page-title">{t('design.fallbackTitle1')}<br />{t('design.fallbackTitle2')}</h1>
      <p className="lead">{t('design.fallbackLead')}</p>
      <div className="row">
        {onReset && <Button onClick={onReset}>{t('common.tryAgain')}</Button>}
        <a className="btn btn--ghost" href="/">{t('common.backToTrips')}</a>
      </div>
      {error?.message && <pre>{String(error.message)}</pre>}
    </main>
  );
}
export default ErrorFallback;
