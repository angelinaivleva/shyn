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
import { useI18n } from '../i18n';
import useTitle from '../routes/useTitle';

export default function Landing() {
  const { t } = useI18n();
  useTitle(null);
  const { data, error, loading, reload } = useAsync(() => listTrips({ size: 8, sort: 'date_asc' }), []);
  const trips = data?.content || [];

  return (
    <>
      <section className="hero container" aria-labelledby="hero-title">
        <h1 id="hero-title" className="hero__title">
          Shyn<span className="sr-only">{t('landing.srTitle')}</span>
        </h1>
        <div className="hero__caption stack">
          <p className="mono caption">{t('landing.exhibit')}</p>
          <p className="display" lang="kk">{t('landing.peak')}</p>
          <p className="lead">
            {t('landing.lead')}
          </p>
          <p className="row">
            <Link to="/trips" className="btn">
              {t('landing.browse')}
            </Link>
          </p>
        </div>
        <div className="hero__art">
          <Suspense fallback={<HeroFallback />}>
            <LazyHero3D />
          </Suspense>
        </div>
      </section>

      <Marquee items={PEAKS} label={t('landing.peaksLabel')} />

      <section className="container stack" aria-labelledby="hall-title">
        <div className="row">
          <h2 id="hall-title" className="page-title">
            {t('landing.hall')}
          </h2>
          <span className="mono caption">{t('landing.upcomingScroll')}</span>
        </div>
        {loading && <Loader label={t('landing.loadingUpcoming')} />}
        {!loading && error && (
          <ErrorState title={t('common.couldNotLoadTrips')} message={errorMessage(error)} onRetry={reload} />
        )}
        {!loading && !error && trips.length === 0 && (
          <EmptyState title={t('landing.emptyTitle')} message={t('landing.emptyMessage')} />
        )}
        {!loading && !error && trips.length > 0 && (
          <ul className="hall" aria-label={t('landing.upcomingList')} tabIndex={0}>
            {trips.map((trip, i) => (
              <li key={trip.id} className="hall__item">
                <TripCard trip={trip} index={i} />
              </li>
            ))}
          </ul>
        )}
        <p>
          <Link to="/trips">{t('landing.seeAll')}</Link>
        </p>
      </section>
    </>
  );
}
