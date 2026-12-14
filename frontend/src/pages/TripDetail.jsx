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
  useToast,
} from '../design';
import { deleteTrip, getTrip } from '../api/trips';
import { joinTrip, leaveTrip } from '../api/registrations';
import { useAuth } from '../context/AuthContext';
import useAsync from '../features/useAsync';
import { errorMessage, statusOf } from '../features/errors';
import useTitle from '../routes/useTitle';
import NotFound from './NotFound';

export default function TripDetail() {
  const { id } = useParams();
  const validId = /^\d+$/.test(id || '');
  const { user, isRole } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { data: trip, error, loading, reload } = useAsync(
    () => (validId ? getTrip(id) : Promise.reject({ response: { status: 404 } })),
    [id, user?.id]
  );
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(null); // 'leave' | 'delete'

  useTitle(trip ? trip.title : 'Trip');

  if (loading && !trip) return <Loader label="Loading trip" />;
  if (error && statusOf(error) === 404) return <NotFound message="This expedition does not exist or was removed." />;
  if (error && !trip) {
    return (
      <div className="container">
        <ErrorState title="Could not load trip" message={errorMessage(error)} onRetry={reload} />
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
    run(() => joinTrip(trip.id), trip.full ? 'Added to the waitlist' : 'You joined the expedition');

  const onLeave = () => run(() => leaveTrip(trip.id), 'You left the expedition');

  const onDelete = async () => {
    setBusy(true);
    try {
      await deleteTrip(trip.id);
      toast.success('Trip deleted');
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
        EXHIBIT {exhibitNo(trip.id)} — {trip.region?.toUpperCase()}
        {trip.past ? ' — ARCHIVED' : ''}
      </p>
      <h1 id="trip-title" className="page-title display">
        {trip.title}
      </h1>

      <RidgeArt profile={profile} seed={trip.id} title={`Ridge study for ${trip.title}`} />

      <div className="detail-grid">
        <div className="stack">
          {profile.length >= 2 && (
            <ElevationLine profile={profile} height={160} label={`Elevation profile of ${trip.title}`} />
          )}
          {trip.description && <p>{trip.description}</p>}
          <dl className="stat-grid">
            <div>
              <dt className="mono caption">Date</dt>
              <dd>{formatDate(trip.startDate)}</dd>
            </div>
            <div>
              <dt className="mono caption">Difficulty</dt>
              <dd>
                <DifficultyScale value={trip.difficulty} />
              </dd>
            </div>
            <div>
              <dt className="mono caption">Distance</dt>
              <dd className="mono">{formatDistance(trip.distanceKm)}</dd>
            </div>
            <div>
              <dt className="mono caption">Elevation gain</dt>
              <dd className="mono">{trip.elevationGainM != null ? formatAltitude(trip.elevationGainM) : '—'}</dd>
            </div>
            <div>
              <dt className="mono caption">Max altitude</dt>
              <dd className="mono">{trip.maxAltitudeM != null ? formatAltitude(trip.maxAltitudeM) : '—'}</dd>
            </div>
            <div>
              <dt className="mono caption">Meeting point</dt>
              <dd>{trip.meetingPoint || '—'}</dd>
            </div>
            <div>
              <dt className="mono caption">Guide</dt>
              <dd>{trip.guide?.displayName || '—'}</dd>
            </div>
          </dl>
        </div>

        <aside className="stack" aria-label="Participation">
          <p className="big-number mono" aria-label={`${trip.confirmedCount} of ${trip.maxParticipants} confirmed`}>
            {trip.confirmedCount} / {trip.maxParticipants}
          </p>
          <p className="mono caption">CONFIRMED</p>
          <p className="mono">
            {trip.full ? 'FULL' : `${trip.availableSeats} SEATS LEFT`} — WAITLIST {trip.waitlistCount}
          </p>
          {trip.past && <p className="status-label">This expedition has already taken place.</p>}

          {trip.myStatus && (
            <p className="status-label" role="status">
              {trip.myStatus === 'CONFIRMED'
                ? 'YOU ARE CONFIRMED'
                : `YOU ARE ON THE WAITLIST — POSITION ${trip.myWaitlistPosition ?? '?'}`}
            </p>
          )}

          {!user && (
            <p>
              <Link to="/login" state={{ from: `/trips/${trip.id}` }} className="btn">
                Log in to join
              </Link>
            </p>
          )}

          {user && !isOwner && !active && (
            <Button onClick={onJoin} loading={busy} disabled={busy || trip.past}>
              {trip.full ? 'Join waitlist' : 'Join expedition'}
            </Button>
          )}

          {user && active && (
            <Button variant="ghost" onClick={() => setConfirm('leave')} disabled={busy || trip.past}>
              {trip.myStatus === 'WAITLISTED' ? 'Leave waitlist' : 'Leave expedition'}
            </Button>
          )}

          {(canEdit || canDelete) && (
            <div className="row">
              {canEdit && (
                <Link to={`/studio/trips/${trip.id}/edit`} className="btn">
                  Edit
                </Link>
              )}
              {canDelete && (
                <Button variant="danger" onClick={() => setConfirm('delete')} disabled={busy}>
                  Delete
                </Button>
              )}
            </div>
          )}
        </aside>
      </div>

      <p>
        <Link to="/trips">Back to all trips</Link>
      </p>

      <ConfirmDialog
        open={confirm === 'leave'}
        title="Leave this expedition?"
        message={
          trip.myStatus === 'WAITLISTED'
            ? 'You will lose your waitlist position.'
            : 'Your seat will go to the first person on the waitlist.'
        }
        confirmLabel="Leave"
        busy={busy}
        onConfirm={onLeave}
        onCancel={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === 'delete'}
        title="Delete this trip?"
        message={`"${trip.title}" and all its registrations will be removed permanently.`}
        confirmLabel="Delete"
        busy={busy}
        onConfirm={onDelete}
        onCancel={() => setConfirm(null)}
      />
    </article>
  );
}
