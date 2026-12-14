import { translate } from './index.jsx';
import { LANGUAGES, messages } from './messages.js';

describe('i18n', () => {
  it('returns Russian and Kazakh texts', () => {
    expect(translate('ru', 'layout.trips')).toBe('Походы');
    expect(translate('kk', 'layout.trips')).toBe('Саяхаттар');
    expect(translate('en', 'layout.trips')).toBe('Trips');
  });

  it('falls back to English, then to the key', () => {
    expect(translate('xx', 'layout.login')).toBe('Login');
    expect(translate('ru', 'nope.missing')).toBe('nope.missing');
  });

  it('interpolates variables', () => {
    expect(translate('en', 'design.seatsLeft', { n: 3 })).toBe('3 SEATS LEFT');
    expect(translate('ru', 'detail.confirmedOf', { n: 2, max: 10 })).toBe('Подтверждено 2 из 10');
  });

  it('every key exists in en, ru and kk for every namespace', () => {
    const missing = [];
    const namespaces = new Set(LANGUAGES.flatMap(({ code }) => Object.keys(messages[code])));
    namespaces.forEach((ns) => {
      const keys = new Set(LANGUAGES.flatMap(({ code }) => Object.keys(messages[code][ns] || {})));
      keys.forEach((key) => {
        LANGUAGES.forEach(({ code }) => {
          const v = messages[code][ns]?.[key];
          if (typeof v !== 'string' || v === '') missing.push(`${code}:${ns}.${key}`);
        });
      });
    });
    expect(missing).toEqual([]);
  });
});
