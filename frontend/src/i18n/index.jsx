import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { LANGUAGES, messages } from './messages.js';

const STORAGE_KEY = 'shyn.lang';
let currentLang = 'en';

export function getLang() {
  return currentLang;
}

export function getLocale(lang = currentLang) {
  return (LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0]).locale;
}

export function translate(lang, key, vars) {
  const [ns, ...rest] = key.split('.');
  const k = rest.join('.');
  const raw = messages[lang]?.[ns]?.[k] ?? messages.en?.[ns]?.[k] ?? key;
  if (!vars) return raw;
  return String(raw).replace(/\{(\w+)\}/g, (_, name) => (vars[name] ?? `{${name}}`));
}

function initialLang() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && LANGUAGES.some((l) => l.code === saved)) return saved;
  } catch {
  }
  return 'en';
}

const I18nContext = createContext({
  lang: 'en',
  setLang: () => {},
  t: (key, vars) => translate('en', key, vars),
});

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(initialLang);
  currentLang = lang;

  useEffect(() => {
    document.documentElement.lang = lang === 'kk' ? 'kk' : lang;
  }, [lang]);

  const setLang = useCallback((code) => {
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch {
    }
    currentLang = code;
    setLangState(code);
  }, []);

  const value = useMemo(() => ({ lang, setLang, t: (key, vars) => translate(lang, key, vars) }), [lang, setLang]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}

export { LANGUAGES };
