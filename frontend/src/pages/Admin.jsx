import { useEffect, useState } from 'react';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Field,
  Loader,
  Pagination,
  RoleBadge,
  Select,
  formatDate,
  useToast,
} from '../design';
import { getStats, listUsers, updateUser } from '../api/admin';
import { useAuth } from '../context/AuthContext';
import useAsync from '../features/useAsync';
import { errorMessage } from '../features/errors';
import { ROLE_OPTIONS } from '../features/options';
import useTitle from '../routes/useTitle';

const STAT_LABELS = [
  ['totalUsers', 'Users'],
  ['hikers', 'Hikers'],
  ['guides', 'Guides'],
  ['admins', 'Admins'],
  ['blockedUsers', 'Blocked'],
  ['totalTrips', 'Trips'],
  ['upcomingTrips', 'Upcoming'],
  ['confirmedRegistrations', 'Confirmed seats'],
  ['waitlistedRegistrations', 'Waitlisted'],
];

export default function Admin() {
  useTitle('Admin');
  const { user: me } = useAuth();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const [target, setTarget] = useState(null);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setQ(search.trim());
      setPage(0);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const stats = useAsync(() => getStats(), []);
  const users = useAsync(() => listUsers({ q, page, size: 20 }), [q, page]);

  const refetch = () => {
    stats.reload();
    users.reload();
  };

  const patch = async (u, body, msg) => {
    setBusyId(u.id);
    try {
      await updateUser(u.id, body);
      toast.success(msg);
      setTarget(null);
      refetch();
    } catch (err) {
      toast.error(errorMessage(err));
      setTarget(null);
      refetch();
    } finally {
      setBusyId(null);
    }
  };

  const list = users.data?.content || [];

  return (
    <section className="container stack" aria-labelledby="admin-title">
      <p className="mono caption">CONTROL ROOM</p>
      <h1 id="admin-title" className="page-title">
        Admin
      </h1>

      <section aria-labelledby="stats-title" className="stack">
        <h2 id="stats-title" className="mono caption">
          STATISTICS
        </h2>
        {stats.loading && !stats.data && <Loader label="Loading statistics" />}
        {stats.error && <ErrorState title="Could not load statistics" message={errorMessage(stats.error)} onRetry={stats.reload} />}
        {stats.data && !stats.error && (
          <dl className="stat-grid">
            {STAT_LABELS.map(([key, label]) => (
              <div key={key}>
                <dt className="mono caption">{label}</dt>
                <dd className="big-number mono">{stats.data[key] ?? 0}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      <section aria-labelledby="users-title" className="stack">
        <h2 id="users-title" className="mono caption">
          USERS {users.data ? `— ${users.data.totalElements}` : ''}
        </h2>
        <div className="filters" role="search">
          <Field label="Search users" name="q" type="search" placeholder="Email or name" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {users.loading && !users.data && <Loader label="Loading users" />}
        {users.error && <ErrorState title="Could not load users" message={errorMessage(users.error)} onRetry={users.reload} />}
        {!users.error && users.data && list.length === 0 && <EmptyState title="No users found" message="Try another search." />}
        {!users.error && list.length > 0 && (
          <div style={{ overflowX: 'auto' }}>
            <table className="table-editorial">
              <caption className="sr-only">Users</caption>
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Email</th>
                  <th scope="col">Role</th>
                  <th scope="col">Status</th>
                  <th scope="col">Joined</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.map((u) => {
                  const self = me && u.id === me.id;
                  return (
                    <tr key={u.id}>
                      <td>
                        {u.displayName} {self && <span className="mono caption">(you)</span>}
                      </td>
                      <td className="mono">{u.email}</td>
                      <td>
                        <div className="row">
                          <RoleBadge role={u.role} />
                          <Select
                            label={`Role for ${u.displayName}`}
                            name={`role-${u.id}`}
                            value={u.role}
                            options={ROLE_OPTIONS}
                            disabled={self || busyId === u.id}
                            onChange={(e) =>
                              e.target.value !== u.role &&
                              patch(u, { role: e.target.value }, `${u.displayName} is now ${e.target.value}`)
                            }
                          />
                        </div>
                      </td>
                      <td>
                        <span className="status-label">{u.blocked ? 'BLOCKED' : 'ACTIVE'}</span>
                      </td>
                      <td className="mono">{formatDate(u.createdAt)}</td>
                      <td>
                        <Button
                          variant={u.blocked ? 'ghost' : 'danger'}
                          disabled={self || busyId === u.id}
                          onClick={() => setTarget(u)}
                          aria-label={`${u.blocked ? 'Unblock' : 'Block'} ${u.displayName}`}
                        >
                          {u.blocked ? 'Unblock' : 'Block'}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {users.data && users.data.totalPages > 1 && (
          <Pagination page={page} totalPages={users.data.totalPages} onChange={setPage} />
        )}
      </section>

      <ConfirmDialog
        open={!!target}
        title={target?.blocked ? 'Unblock this user?' : 'Block this user?'}
        message={
          target
            ? target.blocked
              ? `${target.displayName} will be able to log in again.`
              : `${target.displayName} will be logged out and unable to log in.`
            : ''
        }
        confirmLabel={target?.blocked ? 'Unblock' : 'Block'}
        busy={busyId === target?.id}
        onConfirm={() =>
          patch(target, { blocked: !target.blocked }, `${target.displayName} ${target.blocked ? 'unblocked' : 'blocked'}`)
        }
        onCancel={() => setTarget(null)}
      />
    </section>
  );
}
