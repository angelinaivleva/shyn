import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Button,
  ConfirmDialog,
  DifficultyScale,
  ElevationLine,
  ErrorState,
  Loader,
  RidgeArt,
  exhibitNo,
  formatAltitude,
  formatDistance,
  formatDate,
  regionName,
  useToast,
} from '../design';
import { deleteTrip, getTrip } from '../api/trips';
import { joinTrip, leaveTrip } from '../api/registrations';
import { useAuth } from '../context/AuthContext';
import useAsync from '../features/useAsync';
import { errorMessage, statusOf } from '../features/errors';
import { useI18n } from '../i18n';
import useTitle from '../routes/useTitle';
import NotFound from './NotFound';

export default function TripDetail() {
  const { id } = useParams();
  const validId = /^\d+$/.test(id || '');
  const { t } = useI18n();
  const { user, isRole } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { data: trip, error, loading, reload } = useAsync(
    () => (validId ? getTrip(id) : Promise.reject({ response: { status: 404 } })),
    [id, user?.id]
  );
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(null); // 'leave' | 'delete'

  useTitle(trip ? trip.title : t('detail.docTitle'));

  if (loading && !trip) return <Loader label={t('detail.loading')} />;
  if (error && statusOf(error) === 404) return <NotFound message={t('detail.notFound')} />;
  if (error && !trip) {
    return (
      <div className="container">
        <ErrorState title={t('detail.loadError')} message={errorMessage(error)} onRetry={reload} />
      </div>
    );
  }
  if (!trip) return null;

  const isOwner = !!user && trip.guide?.id === user.id;
  const canEdit = isOwner && isRole('GUIDE', 'ADMIN');
  const canDelete = isOwner || isRole('ADMIN');
  const active = trip.myStatus === 'CONFIRMED' || trip.myStatus === 'WAITLISTED';

  const run = async (action, successMsg) => {
    setBusy(true);
    try {
      await action();
      toast.success(successMsg);
      setConfirm(null);
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
      setConfirm(null);
      if (statusOf(err) === 409 || statusOf(err) === 404) reload();
    } finally {
      setBusy(false);
    }
  };

  const onJoin = () =>
    run(() => joinTrip(trip.id), trip.full ? t('detail.toastWaitlist') : t('detail.toastJoined'));

  const onLeave = () => run(() => leaveTrip(trip.id), t('detail.toastLeft'));

  const onDelete = async () => {
    setBusy(true);
    try {
      await deleteTrip(trip.id);
      toast.success(t('detail.toastDeleted'));
      navigate(isRole('GUIDE', 'ADMIN') && isOwner ? '/studio' : '/trips', { replace: true });
    } catch (err) {
      toast.error(errorMessage(err));
      setConfirm(null);
      setBusy(false);
    }
  };

  const profile = trip.elevationProfile || [];

  return (
    <article className="container stack" aria-labelledby="trip-title">
      <p className="mono caption">
        {t('detail.exhibit', { no: exhibitNo(trip.id) })} — {regionName(trip.region, t)}
        {trip.past ? ` — ${t('detail.archived')}` : ''}
      </p>
      <h1 id="trip-title" className="page-title display">
        {trip.title}
      </h1>

      <RidgeArt profile={profile} seed={trip.id} title={trip.title} />

      <div className="detail-grid">
        <div className="stack">
          {profile.length >= 2 && (
            <ElevationLine profile={profile} height={160} label={t('detail.elevationLabel', { title: trip.title })} />
          )}
          {trip.description && <p>{trip.description}</p>}
          <dl className="stat-grid">
            <div>
              <dt className="mono caption">{t('detail.date')}</dt>
              <dd>{formatDate(trip.startDate)}</dd>
            </div>
            <div>
              <dt className="mono caption">{t('detail.difficulty')}</dt>
              <dd>
                <DifficultyScale value={trip.difficulty} />
              </dd>
            </div>
            <div>
              <dt className="mono caption">{t('detail.distance')}</dt>
              <dd className="mono">{formatDistance(trip.distanceKm)}</dd>
            </div>
            <div>
              <dt className="mono caption">{t('detail.gain')}</dt>
              <dd className="mono">{trip.elevationGainM != null ? formatAltitude(trip.elevationGainM) : '—'}</dd>
            </div>
            <div>
              <dt className="mono caption">{t('detail.maxAlt')}</dt>
              <dd className="mono">{trip.maxAltitudeM != null ? formatAltitude(trip.maxAltitudeM) : '—'}</dd>
            </div>
            <div>
              <dt className="mono caption">{t('detail.meeting')}</dt>
              <dd>{trip.meetingPoint || '—'}</dd>
            </div>
            <div>
              <dt className="mono caption">{t('detail.guide')}</dt>
              <dd>{trip.guide?.displayName || '—'}</dd>
            </div>
          </dl>
        </div>

        <aside className="stack" aria-label={t('detail.participation')}>
          <p className="big-number mono" aria-label={t('detail.confirmedOf', { n: trip.confirmedCount, max: trip.maxParticipants })}>
            {trip.confirmedCount} / {trip.maxParticipants}
          </p>
          <p className="mono caption">{t('detail.confirmed')}</p>
          <p className="mono">
            {trip.full ? t('detail.full') : t('detail.seatsLeft', { n: trip.availableSeats })} — {t('detail.waitlist', { n: trip.waitlistCount })}
          </p>
          {trip.past && <p className="status-label">{t('detail.past')}</p>}

          {trip.myStatus && (
            <p className="status-label" role="status">
              {trip.myStatus === 'CONFIRMED'
                ? t('detail.youConfirmed')
                : t('detail.youWaitlist', { n: trip.myWaitlistPosition ?? '?' })}
            </p>
          )}

          {!user && (
            <p>
              <Link to="/login" state={{ from: `/trips/${trip.id}` }} className="btn">
                {t('detail.loginToJoin')}
              </Link>
            </p>
          )}

          {user && !isOwner && !active && (
            <Button onClick={onJoin} loading={busy} disabled={busy || trip.past}>
              {trip.full ? t('detail.joinWaitlist') : t('detail.join')}
            </Button>
          )}

          {user && active && (
            <Button variant="ghost" onClick={() => setConfirm('leave')} disabled={busy || trip.past}>
              {trip.myStatus === 'WAITLISTED' ? t('detail.leaveWaitlist') : t('detail.leave')}
            </Button>
          )}

          {(canEdit || canDelete) && (
            <div className="row">
              {canEdit && (
                <Link to={`/studio/trips/${trip.id}/edit`} className="btn">
                  {t('common.edit')}
                </Link>
              )}
              {canDelete && (
                <Button variant="danger" onClick={() => setConfirm('delete')} disabled={busy}>
                  {t('common.delete')}
                </Button>
              )}
            </div>
          )}
        </aside>
      </div>

      <p>
        <Link to="/trips">{t('detail.backAll')}</Link>
      </p>

      <ConfirmDialog
        open={confirm === 'leave'}
        title={t('detail.leaveTitle')}
        message={
          trip.myStatus === 'WAITLISTED'
            ? t('detail.leaveWaitlistMsg')
            : t('detail.leaveSeatMsg')
        }
        confirmLabel={t('detail.leaveConfirm')}
        busy={busy}
        onConfirm={onLeave}
        onCancel={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === 'delete'}
        title={t('detail.deleteTitle')}
        message={t('detail.deleteMsg', { title: trip.title })}
        confirmLabel={t('common.delete')}
        busy={busy}
        onConfirm={onDelete}
        onCancel={() => setConfirm(null)}
      />
    </article>
  );
}
