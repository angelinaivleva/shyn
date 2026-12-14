import { useI18n } from '../i18n/index.jsx';
import React from 'react';

export function Loader({ label }) {
  const { t } = useI18n();
  return (
    <div className="loader" role="status" aria-live="polite">
      <span className="loader__line" aria-hidden="true" />
      <span className="mono">{label ?? t('common.loading')}</span>
    </div>
  );
}
export default Loader;
