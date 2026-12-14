import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, ConfirmDialog, EmptyState, ErrorState, Loader, exhibitNo, formatDate, useToast } from '../design';
import { leaveTrip, myRegistrations } from '../api/registrations';
import useAsync from '../features/useAsync';
import { errorMessage } from '../features/errors';
import useTitle from '../routes/useTitle';

function RegistrationTable({ caption, rows, showPosition, onLeave }) {
  return (
    <table className="table-editorial">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          <th scope="col">No.</th>
          <th scope="col">Trip</th>
          <th scope="col">Date</th>
          <th scope="col">Region</th>
          {showPosition && <th scope="col">Position</th>}
          <th scope="col">
            <span className="sr-only">Actions</span>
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
              <Button variant="ghost" onClick={() => onLeave(r)} aria-label={`Leave ${r.trip.title}`}>
                Leave
              </Button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function MyExpeditions() {
  useTitle('My Expeditions');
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
      toast.success(`You left "${target.trip.title}"`);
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
      <p className="mono caption">LOGBOOK — ACTIVE REGISTRATIONS</p>
      <h1 id="me-title" className="page-title">
        My Expeditions
      </h1>
      {loading && !data && <Loader label="Loading your expeditions" />}
      {error && <ErrorState title="Could not load your expeditions" message={errorMessage(error)} onRetry={reload} />}
      {!error && data && regs.length === 0 && (
        <EmptyState
          title="No expeditions yet"
          message="You have not joined any trip."
          action={<Link to="/trips" className="btn">Browse trips</Link>}
        />
      )}
      {!error && regs.length > 0 && (
        <>
          <section className="stack" aria-labelledby="confirmed-title">
            <h2 id="confirmed-title" className="mono caption">
              CONFIRMED — {confirmed.length}
            </h2>
            {confirmed.length ? (
              <RegistrationTable caption="Confirmed expeditions" rows={confirmed} onLeave={setTarget} />
            ) : (
              <p className="caption">No confirmed seats.</p>
            )}
          </section>
          <section className="stack" aria-labelledby="waitlist-title">
            <h2 id="waitlist-title" className="mono caption">
              WAITLIST — {waitlist.length}
            </h2>
            {waitlist.length ? (
              <RegistrationTable caption="Waitlisted expeditions" rows={waitlist} showPosition onLeave={setTarget} />
            ) : (
              <p className="caption">You are not on any waitlist.</p>
            )}
          </section>
        </>
      )}
      <ConfirmDialog
        open={!!target}
        title="Leave this expedition?"
        message={target ? `You will give up your ${target.status === 'WAITLISTED' ? 'waitlist position' : 'seat'} on "${target.trip.title}".` : ''}
        confirmLabel="Leave"
        busy={busy}
        onConfirm={doLeave}
        onCancel={() => setTarget(null)}
      />
    </section>
  );
}
