import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, ConfirmDialog, EmptyState, ErrorState, Loader, exhibitNo, formatDate, useToast } from '../design';
import { leaveTrip, myRegistrations } from '../api/registrations';
import useAsync from '../features/useAsync';
import { errorMessage } from '../features/errors';
import useTitle from '../routes/useTitle';
import { useI18n } from '../i18n';

function RegistrationTable({ caption, rows, showPosition, onLeave }) {
  const { t } = useI18n();
  return (
    <table className="table-editorial">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          <th scope="col">{t('me.colNo')}</th>
          <th scope="col">{t('me.colTrip')}</th>
          <th scope="col">{t('me.colDate')}</th>
          <th scope="col">{t('me.colRegion')}</th>
          {showPosition && <th scope="col">{t('me.colPosition')}</th>}
          <th scope="col">
            <span className="sr-only">{t('me.colActions')}</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id}>
            <td className="mono">{exhibitNo(r.trip.id)}</td>
            <td>
              <Link to={`/trips/${r.trip.id}`}>{r.trip.title}</Link>
            </td>
            <td className="mono">{formatDate(r.trip.startDate)}</td>
            <td>{r.trip.region}</td>
            {showPosition && <td className="mono">#{r.waitlistPosition ?? '?'}</td>}
            <td>
              <Button variant="ghost" onClick={() => onLeave(r)} aria-label={t('me.leaveAria', { title: r.trip.title })}>
                {t('me.leave')}
              </Button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function MyExpeditions() {
  const { t } = useI18n();
  useTitle(t('me.pageTitle'));
  const toast = useToast();
  const { data, error, loading, reload } = useAsync(() => myRegistrations(), []);
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const regs = data || [];
  const confirmed = regs.filter((r) => r.status === 'CONFIRMED');
  const waitlist = regs.filter((r) => r.status === 'WAITLISTED');

  const doLeave = async () => {
    setBusy(true);
    try {
      await leaveTrip(target.trip.id);
      toast.success(t('me.leftToast', { title: target.trip.title }));
      setTarget(null);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
      setTarget(null);
      reload();
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="container stack" aria-labelledby="me-title">
      <p className="mono caption">{t('me.eyebrow')}</p>
      <h1 id="me-title" className="page-title">
        {t('me.pageTitle')}
      </h1>
      {loading && !data && <Loader label={t('me.loading')} />}
      {error && <ErrorState title={t('me.loadError')} message={errorMessage(error)} onRetry={reload} />}
      {!error && data && regs.length === 0 && (
        <EmptyState
          title={t('me.emptyTitle')}
          message={t('me.emptyMessage')}
          action={<Link to="/trips" className="btn">{t('me.browse')}</Link>}
        />
      )}
      {!error && regs.length > 0 && (
        <>
          <section className="stack" aria-labelledby="confirmed-title">
            <h2 id="confirmed-title" className="mono caption">
              {t('me.confirmedHeading', { n: confirmed.length })}
            </h2>
            {confirmed.length ? (
              <RegistrationTable caption={t('me.confirmedCaption')} rows={confirmed} onLeave={setTarget} />
            ) : (
              <p className="caption">{t('me.noConfirmed')}</p>
            )}
          </section>
          <section className="stack" aria-labelledby="waitlist-title">
            <h2 id="waitlist-title" className="mono caption">
              {t('me.waitlistHeading', { n: waitlist.length })}
            </h2>
            {waitlist.length ? (
              <RegistrationTable caption={t('me.waitlistCaption')} rows={waitlist} showPosition onLeave={setTarget} />
            ) : (
              <p className="caption">{t('me.noWaitlist')}</p>
            )}
          </section>
        </>
      )}
      <ConfirmDialog
        open={!!target}
        title={t('me.leaveTitle')}
        message={target ? t(target.status === 'WAITLISTED' ? 'me.leaveWaitlist' : 'me.leaveSeat', { title: target.trip.title }) : ''}
        confirmLabel={t('me.leave')}
        busy={busy}
        onConfirm={doLeave}
        onCancel={() => setTarget(null)}
      />
    </section>
  );
}
