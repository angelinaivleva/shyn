import { useI18n } from '../i18n/index.jsx';
import React from 'react';

export function RoleBadge({ role }) {
  const { t } = useI18n();
  const r = String(role || '').toUpperCase();
  if (!r) return null;
  return <span className={`role-badge role-badge--${r.toLowerCase()}`}>{t(`design.role.${r}`)}</span>;
}
export default RoleBadge;
