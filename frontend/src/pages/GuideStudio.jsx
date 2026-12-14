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

function Participants({ tripId }) {
  const { data, error, loading, reload } = useAsync(() => getParticipants(tripId), [tripId]);
  if (loading) return <Loader label="Loading participants" />;
  if (error) return <ErrorState title="Could not load participants" message={errorMessage(error)} onRetry={reload} />;
  if (!data.length) return <p className="caption">No participants yet.</p>;
  return (
    <ol className="stack">
      {data.map((p) => (
        <li key={p.registrationId} className="row">
          <span>{p.displayName}</span>
          <span className="mono caption">{p.email}</span>
          <span className="status-label">
            {p.status === 'CONFIRMED' ? 'CONFIRMED' : `WAITLIST #${p.waitlistPosition ?? '?'}`}
          </span>
        </li>
      ))}
    </ol>
  );
}

export default function GuideStudio() {
  useTitle('Guide Studio');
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
      toast.success(`"${target.title}" deleted`);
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
      <p className="mono caption">CURATOR'S ROOM — YOUR EXPEDITIONS</p>
      <div className="row">
        <h1 id="studio-title" className="page-title">
          Guide Studio
        </h1>
        <Link to="/studio/new" className="btn">
          New trip
        </Link>
      </div>
      {loading && !data && <Loader label="Loading your trips" />}
      {error && <ErrorState title="Could not load your trips" message={errorMessage(error)} onRetry={reload} />}
      {!error && data && trips.length === 0 && (
        <EmptyState
          title="No trips yet"
          message="Create your first expedition."
          action={<Link to="/studio/new" className="btn">New trip</Link>}
        />
      )}
      {!error && trips.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table className="table-editorial">
            <caption className="sr-only">Your trips</caption>
            <thead>
              <tr>
                <th scope="col">No.</th>
                <th scope="col">Title</th>
                <th scope="col">Date</th>
                <th scope="col">Confirmed</th>
                <th scope="col">Waitlist</th>
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {trips.map((t) => (
                <Fragment key={t.id}>
                  <tr>
                    <td className="mono">{exhibitNo(t.id)}</td>
                    <td>
                      <Link to={`/trips/${t.id}`}>{t.title}</Link>
                      {t.past && <span className="status-label"> PAST</span>}
                    </td>
                    <td className="mono">{formatDate(t.startDate)}</td>
                    <td className="mono">
                      {t.confirmedCount} / {t.maxParticipants}
                    </td>
                    <td className="mono">{t.waitlistCount}</td>
                    <td>
                      <div className="row">
                        <Button
                          variant="ghost"
                          aria-expanded={open === t.id}
                          aria-controls={`participants-${t.id}`}
                          onClick={() => setOpen(open === t.id ? null : t.id)}
                        >
                          {open === t.id ? 'Hide' : 'Participants'}
                        </Button>
                        <Link to={`/studio/trips/${t.id}/edit`} aria-label={`Edit ${t.title}`}>
                          Edit
                        </Link>
                        <Button variant="danger" onClick={() => setTarget(t)} aria-label={`Delete ${t.title}`}>
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                  {open === t.id && (
                    <tr id={`participants-${t.id}`}>
                      <td colSpan={6}>
                        <Participants tripId={t.id} />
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
        title="Delete this trip?"
        message={target ? `"${target.title}" and all its registrations will be removed permanently.` : ''}
        confirmLabel="Delete"
        busy={busy}
        onConfirm={doDelete}
        onCancel={() => setTarget(null)}
      />
    </section>
  );
}
