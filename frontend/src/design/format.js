import { getLocale } from '../i18n';
const TZ = 'Asia/Almaty';

/** exhibitNo(7) -> "07"; exhibitNo(123) -> "123" */
export function exhibitNo(id) {
  const n = Number.parseInt(id, 10);
  if (!Number.isFinite(n) || n < 0) return '00';
  return String(n).padStart(2, '0');
}

/** Groups thousands with a regular space: 4376 -> "4 376" */
export function groupDigits(n) {
  const v = Math.round(Number(n));
  if (!Number.isFinite(v)) return '—';
  const sign = v < 0 ? '-' : '';
  return sign + String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

/** formatAltitude(4376) -> "4 376 M" */
export function formatAltitude(n) {
  if (n === null || n === undefined || n === '' || !Number.isFinite(Number(n))) return '— M';
  return `${groupDigits(n)} M`;
}

/** formatDistance(16.5) -> "16.5 KM" */
export function formatDistance(km) {
  if (km === null || km === undefined || !Number.isFinite(Number(km))) return '— KM';
  const v = Number(km);
  return `${Number.isInteger(v) ? v : v.toFixed(1)} KM`;
}

function toDate(iso) {
  if (!iso) return null;
  if (iso instanceof Date) return iso;
  // Plain date "YYYY-MM-DD": treat as midday Almaty so it never shifts a day.
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return new Date(`${iso}T12:00:00+05:00`);
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** formatDate('2027-01-10') -> "10 JAN 2027" (Asia/Almaty) */
export function formatDate(iso, opts = {}) {
  const d = toDate(iso);
  if (!d) return '—';
  const parts = new Intl.DateTimeFormat(getLocale(), {
    timeZone: TZ, day: '2-digit', month: 'short', year: 'numeric', ...opts,
  }).formatToParts(d);
  const get = (t) => parts.find((p) => p.type === t)?.value ?? '';
  if (opts.hour || opts.minute) {
    return new Intl.DateTimeFormat(getLocale(), { timeZone: TZ, day: '2-digit', month: 'short', year: 'numeric', ...opts })
      .format(d).toUpperCase();
  }
  return `${get('day')} ${get('month').toUpperCase().replace('.', '')} ${get('year')}`.trim();
}

/** formatDateTime(iso) -> "14 DEC 2026, 20:56" (Asia/Almaty) */
export function formatDateTime(iso) {
  const d = toDate(iso);
  if (!d) return '—';
  return new Intl.DateTimeFormat(getLocale(), {
    timeZone: TZ, day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false,
  }).format(d).toUpperCase();
}
