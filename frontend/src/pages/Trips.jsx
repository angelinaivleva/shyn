import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EmptyState, ErrorState, Field, Loader, Pagination, Select, TripCard, Button } from '../design';
import { listTrips } from '../api/trips';
import useAsync from '../features/useAsync';
import { errorMessage } from '../features/errors';
import { difficultyOptions, regionOptions, sortOptions } from '../features/options';
import { useI18n } from '../i18n';
import useTitle from '../routes/useTitle';

const PAGE_SIZE = 12;
const FILTER_KEYS = ['q', 'region', 'difficulty', 'dateFrom', 'sort'];

export default function Trips() {
  const { t } = useI18n();
  useTitle(t('trips.title'));
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const region = params.get('region') || '';
  const difficulty = params.get('difficulty') || '';
  const dateFrom = params.get('dateFrom') || '';
  const sort = params.get('sort') || 'date_asc';
  const page = Math.max(0, Number(params.get('page')) || 0);

  const [search, setSearch] = useState(q);

  // Keep the input in sync when the URL changes externally (back/forward).
  useEffect(() => {
    setSearch(q);
  }, [q]);

  const update = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => {
      if (v === '' || v === null || v === undefined || (k === 'sort' && v === 'date_asc') || (k === 'page' && v === 0)) {
        next.delete(k);
      } else {
        next.set(k, String(v));
      }
    });
    setParams(next, { replace: true });
  };

  // Debounce the free-text search by 300 ms.
  useEffect(() => {
    const trimmed = search.trim();
    if (trimmed === q) return undefined;
    const timer = setTimeout(() => update({ q: trimmed, page: 0 }), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const { data, error, loading, reload } = useAsync(
    () => listTrips({ q, region, difficulty, dateFrom, sort, page, size: PAGE_SIZE }),
    [q, region, difficulty, dateFrom, sort, page]
  );

  const trips = data?.content || [];
  const hasFilters = FILTER_KEYS.some((k) => k !== 'sort' && params.get(k));

  const clear = () => {
    setSearch('');
    setParams(new URLSearchParams(), { replace: true });
  };

  return (
    <section className="container stack" aria-labelledby="trips-title">
      <p className="mono caption">{data ? t('trips.catalogue', { n: data.totalElements }) : t('trips.catalogue', { n: '…' })}</p>
      <h1 id="trips-title" className="page-title">
        {t('trips.title')}
      </h1>

      <form className="filters" role="search" aria-label={t('trips.filter')} onSubmit={(e) => e.preventDefault()}>
        <Field label={t('trips.search')} name="q" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('trips.searchPlaceholder')} />
        <Select label={t('trips.region')} name="region" value={region} options={regionOptions(t)} onChange={(e) => update({ region: e.target.value, page: 0 })} />
        <Select label={t('trips.difficulty')} name="difficulty" value={difficulty} options={difficultyOptions(t)} onChange={(e) => update({ difficulty: e.target.value, page: 0 })} />
        <Field label={t('trips.fromDate')} name="dateFrom" type="date" value={dateFrom} onChange={(e) => update({ dateFrom: e.target.value, page: 0 })} />
        <Select label={t('trips.sort')} name="sort" value={sort} options={sortOptions(t)} onChange={(e) => update({ sort: e.target.value, page: 0 })} />
        {hasFilters && (
          <Button variant="ghost" onClick={clear}>
            {t('trips.clear')}
          </Button>
        )}
      </form>

      <div aria-live="polite" aria-busy={loading}>
        {loading && <Loader label={t('trips.loading')} />}
        {!loading && error && <ErrorState title={t('common.couldNotLoadTrips')} message={errorMessage(error)} onRetry={reload} />}
        {!loading && !error && trips.length === 0 && (
          <EmptyState
            title={t('trips.noneTitle')}
            message={hasFilters ? t('trips.noneFiltered') : t('trips.noneUpcoming')}
            action={hasFilters ? <Button variant="ghost" onClick={clear}>{t('trips.clear')}</Button> : null}
          />
        )}
        {!loading && !error && trips.length > 0 && (
          <ul className="trip-grid" aria-label={t('trips.list')}>
            {trips.map((trip, i) => (
              <li key={trip.id}>
                <TripCard trip={trip} index={page * PAGE_SIZE + i} />
              </li>
            ))}
          </ul>
        )}
      </div>
      {data && data.totalPages > 1 && (
        <Pagination page={page} totalPages={data.totalPages} onChange={(p) => update({ page: p })} />
      )}
    </section>
  );
}
