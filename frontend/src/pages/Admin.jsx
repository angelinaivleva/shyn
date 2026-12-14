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
import useTitle from '../routes/useTitle';
import { useI18n } from '../i18n';

const STAT_LABELS = [
  ['totalUsers', 'admin.statUsers'],
  ['hikers', 'admin.statHikers'],
  ['guides', 'admin.statGuides'],
  ['admins', 'admin.statAdmins'],
  ['blockedUsers', 'admin.statBlocked'],
  ['totalTrips', 'admin.statTrips'],
  ['upcomingTrips', 'admin.statUpcoming'],
  ['confirmedRegistrations', 'admin.statConfirmed'],
  ['waitlistedRegistrations', 'admin.statWaitlisted'],
];

const ROLES = ['HIKER', 'GUIDE', 'ADMIN'];

export default function Admin() {
  const { t } = useI18n();
  useTitle(t('admin.pageTitle'));
  const roleOptions = ROLES.map((r) => ({ value: r, label: t(`admin.role_${r}`) }));
  const { user: me } = useAuth();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const [target, setTarget] = useState(null);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQ(search.trim());
      setPage(0);
    }, 300);
    return () => clearTimeout(timer);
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
      <p className="mono caption">{t('admin.eyebrow')}</p>
      <h1 id="admin-title" className="page-title">
        {t('admin.pageTitle')}
      </h1>

      <section aria-labelledby="stats-title" className="stack">
        <h2 id="stats-title" className="mono caption">
          {t('admin.statistics')}
        </h2>
        {stats.loading && !stats.data && <Loader label={t('admin.loadingStats')} />}
        {stats.error && <ErrorState title={t('admin.statsError')} message={errorMessage(stats.error)} onRetry={stats.reload} />}
        {stats.data && !stats.error && (
          <dl className="stat-grid">
            {STAT_LABELS.map(([key, label]) => (
              <div key={key}>
                <dt className="mono caption">{t(label)}</dt>
                <dd className="big-number mono">{stats.data[key] ?? 0}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      <section aria-labelledby="users-title" className="stack">
        <h2 id="users-title" className="mono caption">
          {t('admin.usersHeading')} {users.data ? `— ${users.data.totalElements}` : ''}
        </h2>
        <div className="filters" role="search">
          <Field label={t('admin.searchLabel')} name="q" type="search" placeholder={t('admin.searchPlaceholder')} value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {users.loading && !users.data && <Loader label={t('admin.loadingUsers')} />}
        {users.error && <ErrorState title={t('admin.usersError')} message={errorMessage(users.error)} onRetry={users.reload} />}
        {!users.error && users.data && list.length === 0 && <EmptyState title={t('admin.noUsers')} message={t('admin.tryAnother')} />}
        {!users.error && list.length > 0 && (
          <div style={{ overflowX: 'auto' }}>
            <table className="table-editorial">
              <caption className="sr-only">{t('admin.tableCaption')}</caption>
              <thead>
                <tr>
                  <th scope="col">{t('admin.colName')}</th>
                  <th scope="col">{t('admin.colEmail')}</th>
                  <th scope="col">{t('admin.colRole')}</th>
                  <th scope="col">{t('admin.colStatus')}</th>
                  <th scope="col">{t('admin.colJoined')}</th>
                  <th scope="col">
                    <span className="sr-only">{t('admin.colActions')}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.map((u) => {
                  const self = me && u.id === me.id;
                  return (
                    <tr key={u.id}>
                      <td>
                        {u.displayName} {self && <span className="mono caption">{t('admin.you')}</span>}
                      </td>
                      <td className="mono">{u.email}</td>
                      <td>
                        <div className="row">
                          <RoleBadge role={u.role} />
                          <Select
                            label={t('admin.roleFor', { name: u.displayName })}
                            name={`role-${u.id}`}
                            value={u.role}
                            options={roleOptions}
                            disabled={self || busyId === u.id}
                            onChange={(e) =>
                              e.target.value !== u.role &&
                              patch(u, { role: e.target.value }, t('admin.roleChanged', { name: u.displayName, role: t(`admin.role_${e.target.value}`) }))
                            }
                          />
                        </div>
                      </td>
                      <td>
                        <span className="status-label">{u.blocked ? t('admin.blocked') : t('admin.active')}</span>
                      </td>
                      <td className="mono">{formatDate(u.createdAt)}</td>
                      <td>
                        <Button
                          variant={u.blocked ? 'ghost' : 'danger'}
                          disabled={self || busyId === u.id}
                          onClick={() => setTarget(u)}
                          aria-label={t(u.blocked ? 'admin.unblockAria' : 'admin.blockAria', { name: u.displayName })}
                        >
                          {u.blocked ? t('admin.unblock') : t('admin.block')}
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
        title={target?.blocked ? t('admin.unblockTitle') : t('admin.blockTitle')}
        message={
          target
            ? t(target.blocked ? 'admin.unblockMessage' : 'admin.blockMessage', { name: target.displayName })
            : ''
        }
        confirmLabel={target?.blocked ? t('admin.unblock') : t('admin.block')}
        busy={busyId === target?.id}
        onConfirm={() =>
          patch(target, { blocked: !target.blocked }, t(target.blocked ? 'admin.unblockedToast' : 'admin.blockedToast', { name: target.displayName }))
        }
        onCancel={() => setTarget(null)}
      />
    </section>
  );
}
