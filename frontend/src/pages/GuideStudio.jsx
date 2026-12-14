import { Fragment, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Loader,
  Pagination,
  exhibitNo,
  formatDate,
  useToast,
} from '../design';
import { deleteTrip, getParticipants, listTrips } from '../api/trips';
import useAsync from '../features/useAsync';
import { errorMessage } from '../features/errors';
import useTitle from '../routes/useTitle';
import { useI18n } from '../i18n';

function Participants({ tripId }) {
  const { t } = useI18n();
  const { data, error, loading, reload } = useAsync(() => getParticipants(tripId), [tripId]);
  if (loading) return <Loader label={t('studio.loadingParticipants')} />;
  if (error) return <ErrorState title={t('studio.participantsError')} message={errorMessage(error)} onRetry={reload} />;
  if (!data.length) return <p className="caption">{t('studio.noParticipants')}</p>;
  return (
    <ol className="stack">
      {data.map((p) => (
        <li key={p.registrationId} className="row">
          <span>{p.displayName}</span>
          <span className="mono caption">{p.email}</span>
          <span className="status-label">
            {p.status === 'CONFIRMED' ? t('studio.confirmed') : t('studio.waitlistPos', { n: p.waitlistPosition ?? '?' })}
          </span>
        </li>
      ))}
    </ol>
  );
}

export default function GuideStudio() {
  const { t } = useI18n();
  useTitle(t('studio.pageTitle'));
  const toast = useToast();
  const [page, setPage] = useState(0);
  const { data, error, loading, reload } = useAsync(
    () => listTrips({ mine: true, includePast: true, sort: 'date_asc', page, size: 20 }),
    [page]
  );
  const [open, setOpen] = useState(null);
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  const trips = data?.content || [];

  const doDelete = async () => {
    setBusy(true);
    try {
      await deleteTrip(target.id);
      toast.success(t('studio.deletedToast', { title: target.title }));
      setTarget(null);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
      setTarget(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="container stack" aria-labelledby="studio-title">
      <p className="mono caption">{t('studio.eyebrow')}</p>
      <div className="row">
        <h1 id="studio-title" className="page-title">
          {t('studio.pageTitle')}
        </h1>
        <Link to="/studio/new" className="btn">
          {t('studio.newTrip')}
        </Link>
      </div>
      {loading && !data && <Loader label={t('studio.loading')} />}
      {error && <ErrorState title={t('studio.loadError')} message={errorMessage(error)} onRetry={reload} />}
      {!error && data && trips.length === 0 && (
        <EmptyState
          title={t('studio.emptyTitle')}
          message={t('studio.emptyMessage')}
          action={<Link to="/studio/new" className="btn">{t('studio.newTrip')}</Link>}
        />
      )}
      {!error && trips.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table className="table-editorial">
            <caption className="sr-only">{t('studio.tableCaption')}</caption>
            <thead>
              <tr>
                <th scope="col">{t('studio.colNo')}</th>
                <th scope="col">{t('studio.colTitle')}</th>
                <th scope="col">{t('studio.colDate')}</th>
                <th scope="col">{t('studio.colConfirmed')}</th>
                <th scope="col">{t('studio.colWaitlist')}</th>
                <th scope="col">
                  <span className="sr-only">{t('studio.colActions')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {trips.map((trip) => (
                <Fragment key={trip.id}>
                  <tr>
                    <td className="mono">{exhibitNo(trip.id)}</td>
                    <td>
                      <Link to={`/trips/${trip.id}`}>{trip.title}</Link>
                      {trip.past && <span className="status-label"> {t('studio.past')}</span>}
                    </td>
                    <td className="mono">{formatDate(trip.startDate)}</td>
                    <td className="mono">
                      {trip.confirmedCount} / {trip.maxParticipants}
                    </td>
                    <td className="mono">{trip.waitlistCount}</td>
                    <td>
                      <div className="row">
                        <Button
                          variant="ghost"
                          aria-expanded={open === trip.id}
                          aria-controls={`participants-${trip.id}`}
                          onClick={() => setOpen(open === trip.id ? null : trip.id)}
                        >
                          {open === trip.id ? t('studio.hide') : t('studio.participants')}
                        </Button>
                        <Link to={`/studio/trips/${trip.id}/edit`} aria-label={t('studio.editAria', { title: trip.title })}>
                          {t('studio.edit')}
                        </Link>
                        <Button variant="danger" onClick={() => setTarget(trip)} aria-label={t('studio.deleteAria', { title: trip.title })}>
                          {t('studio.delete')}
                        </Button>
                      </div>
                    </td>
                  </tr>
                  {open === trip.id && (
                    <tr id={`participants-${trip.id}`}>
                      <td colSpan={6}>
                        <Participants tripId={trip.id} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && data.totalPages > 1 && <Pagination page={page} totalPages={data.totalPages} onChange={setPage} />}
      <ConfirmDialog
        open={!!target}
        title={t('studio.deleteTitle')}
        message={target ? t('studio.deleteMessage', { title: target.title }) : ''}
        confirmLabel={t('studio.delete')}
        busy={busy}
        onConfirm={doDelete}
        onCancel={() => setTarget(null)}
      />
    </section>
  );
}
