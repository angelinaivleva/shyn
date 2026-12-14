import client from './client';

export const listUsers = ({ q, page = 0, size = 20 } = {}) =>
  client
    .get('/api/admin/users', { params: { ...(q ? { q } : {}), page, size } })
    .then((r) => r.data);

export const updateUser = (id, patch) =>
  client.patch(`/api/admin/users/${id}`, patch).then((r) => r.data);

export const getStats = () => client.get('/api/admin/stats').then((r) => r.data);
