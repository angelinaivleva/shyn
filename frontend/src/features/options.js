import { REGIONS } from './validation';

export const REGION_OPTIONS = [{ value: '', label: 'All regions' }, ...REGIONS.map((r) => ({ value: r, label: r }))];

export const DIFFICULTY_OPTIONS = [
  { value: '', label: 'Any difficulty' },
  ...[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: `${n} / 5` })),
];

export const SORT_OPTIONS = [
  { value: 'date_asc', label: 'Date — soonest first' },
  { value: 'date_desc', label: 'Date — latest first' },
  { value: 'difficulty_asc', label: 'Difficulty — easiest first' },
  { value: 'difficulty_desc', label: 'Difficulty — hardest first' },
  { value: 'title_asc', label: 'Title — A to Z' },
];

/** Translated option lists. Values stay identical to the English arrays above. */
export const regionOptions = (t) => [
  { value: '', label: t('trips.allRegions') },
  ...REGIONS.map((r) => ({ value: r, label: t(`trips.region.${r}`) })),
];

export const difficultyOptions = (t) => [
  { value: '', label: t('trips.anyDifficulty') },
  ...[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: `${n} / 5 — ${t(`design.diff.${n}`)}` })),
];

const SORT_KEYS = {
  date_asc: 'trips.sortDateAsc',
  date_desc: 'trips.sortDateDesc',
  difficulty_asc: 'trips.sortDiffAsc',
  difficulty_desc: 'trips.sortDiffDesc',
  title_asc: 'trips.sortTitleAsc',
};

export const sortOptions = (t) => SORT_OPTIONS.map((o) => ({ value: o.value, label: t(SORT_KEYS[o.value]) }));

export const ROLE_OPTIONS = ['HIKER', 'GUIDE', 'ADMIN'].map((r) => ({ value: r, label: r }));

export const PEAKS = [
  { name: 'Talgar', altitude: 4979 },
  { name: 'Pik Bolshoy Almatinsky', altitude: 3680 },
  { name: 'Pik Komsomola', altitude: 4376 },
  { name: 'Pik Furmanova', altitude: 3053 },
  { name: 'Kumbel', altitude: 3200 },
  { name: 'Pik Amangeldy', altitude: 3999 },
  { name: 'Khan Tengri', altitude: 7010 },
];
