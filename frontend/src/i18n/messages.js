// Collects every namespace file into { en: { ns: {...} }, ru: {...}, kk: {...} }.
import common from './locales/common.js';
import layout from './locales/layout.js';
import landing from './locales/landing.js';
import trips from './locales/trips.js';
import detail from './locales/detail.js';
import auth from './locales/auth.js';
import me from './locales/me.js';
import studio from './locales/studio.js';
import form from './locales/form.js';
import admin from './locales/admin.js';
import validation from './locales/validation.js';
import design from './locales/design.js';

const namespaces = { common, layout, landing, trips, detail, auth, me, studio, form, admin, validation, design };

export const LANGUAGES = [
  { code: 'en', label: 'EN', name: 'English', locale: 'en-GB' },
  { code: 'ru', label: 'RU', name: 'Русский', locale: 'ru-RU' },
  { code: 'kk', label: 'KZ', name: 'Қазақша', locale: 'kk-KZ' },
];

export const messages = Object.fromEntries(
  LANGUAGES.map(({ code }) => [
    code,
    Object.fromEntries(Object.entries(namespaces).map(([ns, dict]) => [ns, dict[code] || {}])),
  ]),
);
