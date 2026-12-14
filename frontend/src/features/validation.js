// Client-side validation mirroring the server rules (CONTRACT §3 / §4).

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
  if (!v) return 'Email is required';
  if (v.length > 120) return 'Email must be at most 120 characters';
  if (!EMAIL_RE.test(v)) return 'Enter a valid email address';
  return null;
}

export function validateLogin(values = {}) {
  const errors = {};
  const email = validateEmail(values.email);
  if (email) errors.email = email;
  if (!str(values.password)) errors.password = 'Password is required';
  return errors;
}

export function validateRegister(values = {}) {
  const errors = {};
  const email = validateEmail(values.email);
  if (email) errors.email = email;

  const password = values.password === undefined || values.password === null ? '' : String(values.password);
  if (!password) errors.password = 'Password is required';
  else if (password.length < 8) errors.password = 'Password must be at least 8 characters';
  else if (!/[A-Za-z]/.test(password) || !/\d/.test(password))
    errors.password = 'Password must contain at least one letter and one digit';

  const name = str(values.displayName);
  if (!name) errors.displayName = 'Display name is required';
  else if (name.length < 2 || name.length > 80)
    errors.displayName = 'Display name must be 2-80 characters';
  return errors;
}

function numberRule(raw, { min, max, integer, required, label }) {
  const v = str(raw);
  if (!v) return required ? `${label} is required` : null;
  const n = Number(v);
  if (!Number.isFinite(n)) return `${label} must be a number`;
  if (integer && !Number.isInteger(n)) return `${label} must be a whole number`;
  if (n < min || n > max) return `${label} must be between ${min} and ${max}`;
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
  if (!title) errors.title = 'Title is required';
  else if (title.length < 3 || title.length > 120) errors.title = 'Title must be 3-120 characters';

  const region = str(values.region);
  if (!region) errors.region = 'Region is required';
  else if (region.length > 60) errors.region = 'Region must be at most 60 characters';

  if (str(values.description).length > 2000)
    errors.description = 'Description must be at most 2000 characters';

  const startDate = str(values.startDate);
  if (!startDate) errors.startDate = 'Start date is required';
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) errors.startDate = 'Enter a valid date';
  else if (startDate < today) errors.startDate = 'Start date must be today or later';

  const rules = {
    difficulty: { min: 1, max: 5, integer: true, required: true, label: 'Difficulty' },
    maxParticipants: { min: 1, max: 100, integer: true, required: true, label: 'Max participants' },
    distanceKm: { min: 0, max: 200, integer: false, required: false, label: 'Distance' },
    elevationGainM: { min: 0, max: 9000, integer: true, required: false, label: 'Elevation gain' },
    maxAltitudeM: { min: 0, max: 8000, integer: true, required: false, label: 'Max altitude' },
  };
  Object.entries(rules).forEach(([field, rule]) => {
    const msg = numberRule(values[field], rule);
    if (msg) errors[field] = msg;
  });

  if (str(values.meetingPoint).length > 200)
    errors.meetingPoint = 'Meeting point must be at most 200 characters';

  const profileText = str(values.elevationProfile);
  if (profileText) {
    const profile = parseProfile(profileText);
    if (!profile || profile.length < 2 || profile.length > 40 || profile.some((n) => n > 8000)) {
      errors.elevationProfile = 'Use 2-40 comma-separated whole numbers between 0 and 8000';
    }
  }
  return errors;
}

export const hasErrors = (errors) => Object.keys(errors || {}).length > 0;
