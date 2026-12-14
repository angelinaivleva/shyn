import { describe, it, expect } from 'vitest';
import { validateLogin, validateRegister, validateTrip, parseProfile, almatyToday } from './validation';

const TODAY = '2026-12-14';
const validTrip = {
  title: 'Kolsai Lakes',
  region: 'Kolsai',
  description: 'Lakes',
  startDate: '2027-01-10',
  difficulty: '3',
  distanceKm: '16.5',
  elevationGainM: '820',
  maxAltitudeM: '2850',
  maxParticipants: '10',
  meetingPoint: 'Sayran',
  elevationProfile: '1800,2100,2500',
};

describe('validateLogin', () => {
  it('requires email and password', () => {
    const e = validateLogin({});
    expect(e.email).toBeTruthy();
    expect(e.password).toBeTruthy();
  });
  it('rejects malformed email', () => {
    expect(validateLogin({ email: 'nope', password: 'x' }).email).toMatch(/valid email/);
  });
  it('accepts valid input and trims email', () => {
    expect(validateLogin({ email: '  hiker@shyn.kz ', password: 'secret12' })).toEqual({});
  });
});

describe('validateRegister', () => {
  const ok = { email: 'a@b.kz', password: 'passw0rd', displayName: 'Aru' };
  it('accepts valid input', () => {
    expect(validateRegister(ok)).toEqual({});
  });
  it('requires all fields', () => {
    expect(Object.keys(validateRegister({})).sort()).toEqual(['displayName', 'email', 'password']);
  });
  it('enforces password min length 8', () => {
    expect(validateRegister({ ...ok, password: 'a1b2' }).password).toMatch(/8/);
  });
  it('requires a letter and a digit', () => {
    expect(validateRegister({ ...ok, password: 'abcdefgh' }).password).toMatch(/digit/);
    expect(validateRegister({ ...ok, password: '12345678' }).password).toMatch(/letter/);
  });
  it('enforces displayName 2-80 after trim', () => {
    expect(validateRegister({ ...ok, displayName: ' A ' }).displayName).toBeTruthy();
    expect(validateRegister({ ...ok, displayName: 'x'.repeat(81) }).displayName).toBeTruthy();
    expect(validateRegister({ ...ok, displayName: 'x'.repeat(80) }).displayName).toBeUndefined();
  });
});

describe('validateTrip', () => {
  const v = (patch) => validateTrip({ ...validTrip, ...patch }, { today: TODAY });
  it('accepts a valid trip', () => {
    expect(v({})).toEqual({});
  });
  it('title 3-120', () => {
    expect(v({ title: 'ab' }).title).toBeTruthy();
    expect(v({ title: '   ' }).title).toBeTruthy();
    expect(v({ title: 'x'.repeat(121) }).title).toBeTruthy();
  });
  it('region required', () => {
    expect(v({ region: '' }).region).toBeTruthy();
  });
  it('startDate required and today or later', () => {
    expect(v({ startDate: '' }).startDate).toBeTruthy();
    expect(v({ startDate: '2026-12-13' }).startDate).toMatch(/today or later/);
    expect(v({ startDate: TODAY }).startDate).toBeUndefined();
  });
  it('difficulty 1-5 integer', () => {
    expect(v({ difficulty: '0' }).difficulty).toBeTruthy();
    expect(v({ difficulty: '6' }).difficulty).toBeTruthy();
    expect(v({ difficulty: '2.5' }).difficulty).toBeTruthy();
  });
  it('maxParticipants 1-100', () => {
    expect(v({ maxParticipants: '0' }).maxParticipants).toBeTruthy();
    expect(v({ maxParticipants: '101' }).maxParticipants).toBeTruthy();
    expect(v({ maxParticipants: '' }).maxParticipants).toBeTruthy();
  });
  it('numeric ranges', () => {
    expect(v({ distanceKm: '201' }).distanceKm).toBeTruthy();
    expect(v({ distanceKm: '-1' }).distanceKm).toBeTruthy();
    expect(v({ elevationGainM: '9001' }).elevationGainM).toBeTruthy();
    expect(v({ maxAltitudeM: '8001' }).maxAltitudeM).toBeTruthy();
    expect(v({ maxAltitudeM: 'abc' }).maxAltitudeM).toBeTruthy();
  });
  it('elevationProfile empty or 2-40 ints 0-8000', () => {
    expect(v({ elevationProfile: '' }).elevationProfile).toBeUndefined();
    expect(v({ elevationProfile: '1800' }).elevationProfile).toBeTruthy();
    expect(v({ elevationProfile: '1800,abc' }).elevationProfile).toBeTruthy();
    expect(v({ elevationProfile: '1800,9000' }).elevationProfile).toBeTruthy();
    expect(v({ elevationProfile: '1800,-5' }).elevationProfile).toBeTruthy();
    expect(v({ elevationProfile: Array(41).fill('100').join(',') }).elevationProfile).toBeTruthy();
    expect(v({ elevationProfile: ' 1800 , 2100 ' }).elevationProfile).toBeUndefined();
  });
});

describe('helpers', () => {
  it('parseProfile', () => {
    expect(parseProfile('1, 2,3')).toEqual([1, 2, 3]);
    expect(parseProfile('')).toEqual([]);
    expect(parseProfile('1,x')).toBeNull();
  });
  it('almatyToday uses UTC+5', () => {
    expect(almatyToday(new Date('2026-12-14T20:00:00Z'))).toBe('2026-12-15');
    expect(almatyToday(new Date('2026-12-14T10:00:00Z'))).toBe('2026-12-14');
  });
});
