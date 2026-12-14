// Client-side validation mirroring the server rules (CONTRACT §3 / §4).
import { getLang, translate } from '../i18n';

/** Translated validation message in the current language (English outside the provider). */
const m = (key, vars) => translate(getLang(), `validation.${key}`, vars);

export const REGIONS = ['Ile-Alatau', 'Talgar', 'Kolsai', 'Charyn', 'Medeu'];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const str = (v) => (v === undefined || v === null ? '' : String(v).trim());

/** Today's date (YYYY-MM-DD) in Asia/Almaty. */
export function almatyToday(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Almaty',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

function validateEmail(value) {
  const v = str(value);
  if (!v) return m('emailRequired');
  if (v.length > 120) return m('emailMax', { max: 120 });
  if (!EMAIL_RE.test(v)) return m('emailInvalid');
  return null;
}

export function validateLogin(values = {}) {
  const errors = {};
  const email = validateEmail(values.email);
  if (email) errors.email = email;
  if (!str(values.password)) errors.password = m('passwordRequired');
  return errors;
}

export function validateRegister(values = {}) {
  const errors = {};
  const email = validateEmail(values.email);
  if (email) errors.email = email;

  const password = values.password === undefined || values.password === null ? '' : String(values.password);
  if (!password) errors.password = m('passwordRequired');
  else if (password.length < 8) errors.password = m('passwordMin', { min: 8 });
  else if (!/[A-Za-z]/.test(password) || !/\d/.test(password))
    errors.password = m('passwordLetterDigit');

  const name = str(values.displayName);
  if (!name) errors.displayName = m('nameRequired');
  else if (name.length < 2 || name.length > 80)
    errors.displayName = m('nameLength', { min: 2, max: 80 });
  return errors;
}

function numberRule(raw, { min, max, integer, required, label }) {
  const v = str(raw);
  if (!v) return required ? m('fieldRequired', { label: m(label) }) : null;
  const n = Number(v);
  if (!Number.isFinite(n)) return m('fieldNumber', { label: m(label) });
  if (integer && !Number.isInteger(n)) return m('fieldWhole', { label: m(label) });
  if (n < min || n > max) return m('fieldBetween', { label: m(label), min, max });
  return null;
}

/** Parses "1800, 2100" into [1800, 2100]; returns null if invalid. */
export function parseProfile(text) {
  const v = str(text);
  if (!v) return [];
  const parts = v.split(',').map((p) => p.trim());
  if (parts.some((p) => !/^\d+$/.test(p))) return null;
  return parts.map(Number);
}

export function validateTrip(values = {}, { today = almatyToday() } = {}) {
  const errors = {};
  const title = str(values.title);
  if (!title) errors.title = m('titleRequired');
  else if (title.length < 3 || title.length > 120) errors.title = m('titleLength', { min: 3, max: 120 });

  const region = str(values.region);
  if (!region) errors.region = m('regionRequired');
  else if (region.length > 60) errors.region = m('regionMax', { max: 60 });

  if (str(values.description).length > 2000)
    errors.description = m('descriptionMax', { max: 2000 });

  const startDate = str(values.startDate);
  if (!startDate) errors.startDate = m('startDateRequired');
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) errors.startDate = m('dateInvalid');
  else if (startDate < today) errors.startDate = m('startDatePast');

  const rules = {
    difficulty: { min: 1, max: 5, integer: true, required: true, label: 'labelDifficulty' },
    maxParticipants: { min: 1, max: 100, integer: true, required: true, label: 'labelMaxParticipants' },
    distanceKm: { min: 0, max: 200, integer: false, required: false, label: 'labelDistance' },
    elevationGainM: { min: 0, max: 9000, integer: true, required: false, label: 'labelElevationGain' },
    maxAltitudeM: { min: 0, max: 8000, integer: true, required: false, label: 'labelMaxAltitude' },
  };
  Object.entries(rules).forEach(([field, rule]) => {
    const msg = numberRule(values[field], rule);
    if (msg) errors[field] = msg;
  });

  if (str(values.meetingPoint).length > 200)
    errors.meetingPoint = m('meetingPointMax', { max: 200 });

  const profileText = str(values.elevationProfile);
  if (profileText) {
    const profile = parseProfile(profileText);
    if (!profile || profile.length < 2 || profile.length > 40 || profile.some((n) => n > 8000)) {
      errors.elevationProfile = m('elevationProfile');
    }
  }
  return errors;
}

export const hasErrors = (errors) => Object.keys(errors || {}).length > 0;
