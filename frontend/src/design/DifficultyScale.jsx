import { useI18n } from '../i18n/index.jsx';
import React from 'react';


export function DifficultyScale({ value = 0, max = 5, showLabel = true }) {
  const { t } = useI18n();
  const v = Math.max(0, Math.min(max, Math.round(Number(value) || 0)));
  return (
    <span className="difficulty" role="img" aria-label={`${t('design.difficultyLabel', { v, max })}${v >= 1 && v <= 5 ? ` — ${t(`design.diff.${v}`)}` : ''}`}>
      <span className="difficulty__bars" aria-hidden="true">
        {Array.from({ length: max }, (_, i) => (
          <span key={i} className="difficulty__bar" data-on={i < v ? 'true' : 'false'} style={{ height: `${40 + (i * 60) / (max - 1 || 1)}%` }} />
        ))}
      </span>
      {showLabel && <span className="mono" aria-hidden="true">D{v}/{max}</span>}
    </span>
  );
}
export default DifficultyScale;
