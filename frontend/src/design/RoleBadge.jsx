import React from 'react';

export function RoleBadge({ role }) {
  const r = String(role || '').toUpperCase();
  if (!r) return null;
  return <span className={`role-badge role-badge--${r.toLowerCase()}`}>{r}</span>;
}
export default RoleBadge;
