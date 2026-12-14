import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EmptyState, ErrorState, Field, Loader, Pagination, Select, TripCard, Button } from '../design';
import { listTrips } from '../api/trips';
import useAsync from '../features/useAsync';
import { errorMessage } from '../features/errors';
import { DIFFICULTY_OPTIONS, REGION_OPTIONS, SORT_OPTIONS } from '../features/options';
import useTitle from '../routes/useTitle';

const PAGE_SIZE = 12;
const FILTER_KEYS = ['q', 'region', 'difficulty', 'dateFrom', 'sort'];

export default function Trips() {
  useTitle('Trips');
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
    const t = setTimeout(() => update({ q: trimmed, page: 0 }), 300);
    return () => clearTimeout(t);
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
      <p className="mono caption">CATALOGUE — {data ? `${data.totalElements} EXHIBITS` : '...'}</p>
      <h1 id="trips-title" className="page-title">
        Trips
      </h1>

      <form className="filters" role="search" aria-label="Filter trips" onSubmit={(e) => e.preventDefault()}>
        <Field label="Search" name="q" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Title, region, description" />
        <Select label="Region" name="region" value={region} options={REGION_OPTIONS} onChange={(e) => update({ region: e.target.value, page: 0 })} />
        <Select label="Difficulty" name="difficulty" value={difficulty} options={DIFFICULTY_OPTIONS} onChange={(e) => update({ difficulty: e.target.value, page: 0 })} />
        <Field label="From date" name="dateFrom" type="date" value={dateFrom} onChange={(e) => update({ dateFrom: e.target.value, page: 0 })} />
        <Select label="Sort" name="sort" value={sort} options={SORT_OPTIONS} onChange={(e) => update({ sort: e.target.value, page: 0 })} />
        {hasFilters && (
          <Button variant="ghost" onClick={clear}>
            Clear filters
          </Button>
        )}
      </form>

      <div aria-live="polite" aria-busy={loading}>
        {loading && <Loader label="Loading trips" />}
        {!loading && error && <ErrorState title="Could not load trips" message={errorMessage(error)} onRetry={reload} />}
        {!loading && !error && trips.length === 0 && (
          <EmptyState
            title="No trips found"
            message={hasFilters ? 'No expedition matches these filters.' : 'No upcoming expeditions yet.'}
            action={hasFilters ? <Button variant="ghost" onClick={clear}>Clear filters</Button> : null}
          />
        )}
        {!loading && !error && trips.length > 0 && (
          <ul className="trip-grid" aria-label="Trips">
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
