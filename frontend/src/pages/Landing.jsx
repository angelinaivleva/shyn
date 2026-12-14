import { Suspense } from 'react';
import { Link } from 'react-router-dom';
import {
  EmptyState,
  ErrorState,
  HeroFallback,
  LazyHero3D,
  Loader,
  Marquee,
  TripCard,
} from '../design';
import { listTrips } from '../api/trips';
import useAsync from '../features/useAsync';
import { errorMessage } from '../features/errors';
import { PEAKS } from '../features/options';
import useTitle from '../routes/useTitle';

export default function Landing() {
  useTitle(null);
  const { data, error, loading, reload } = useAsync(() => listTrips({ size: 8, sort: 'date_asc' }), []);
  const trips = data?.content || [];

  return (
    <>
      <section className="hero container" aria-labelledby="hero-title">
        <h1 id="hero-title" className="hero__title">
          Shyn<span className="sr-only"> — hiking expeditions in the Almaty region</span>
        </h1>
        <div className="hero__caption stack">
          <p className="mono caption">EXHIBIT 00 — THE MOUNTAIN · 43.0567 N / 76.9876 E</p>
          <p className="display" lang="kk">шың — peak</p>
          <p className="lead">
            Guided expeditions into the ridges above Almaty. Small groups, honest difficulty,
            a waitlist that keeps its order.
          </p>
          <p className="row">
            <Link to="/trips" className="btn">
              Browse expeditions
            </Link>
          </p>
        </div>
        <div className="hero__art">
          <Suspense fallback={<HeroFallback />}>
            <LazyHero3D />
          </Suspense>
        </div>
      </section>

      <Marquee items={PEAKS} label="Peaks of the Zailiyskiy Alatau" />

      <section className="container stack" aria-labelledby="hall-title">
        <div className="row">
          <h2 id="hall-title" className="page-title">
            The exhibition hall
          </h2>
          <span className="mono caption">UPCOMING — SCROLL HORIZONTALLY</span>
        </div>
        {loading && <Loader label="Loading upcoming trips" />}
        {!loading && error && (
          <ErrorState title="Could not load trips" message={errorMessage(error)} onRetry={reload} />
        )}
        {!loading && !error && trips.length === 0 && (
          <EmptyState title="The hall is empty" message="No upcoming expeditions yet. Check back soon." />
        )}
        {!loading && !error && trips.length > 0 && (
          <ul className="hall" aria-label="Upcoming expeditions" tabIndex={0}>
            {trips.map((trip, i) => (
              <li key={trip.id} className="hall__item">
                <TripCard trip={trip} index={i} />
              </li>
            ))}
          </ul>
        )}
        <p>
          <Link to="/trips">See all expeditions</Link>
        </p>
      </section>
    </>
  );
}
