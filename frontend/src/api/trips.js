import client from './client';

function clean(params) {
  const out = {};
  Object.entries(params || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') out[k] = v;
  });
  return out;
}

export const listTrips = (params) =>
  client.get('/api/trips', { params: clean(params) }).then((r) => r.data);

export const getTrip = (id) => client.get(`/api/trips/${id}`).then((r) => r.data);

export const createTrip = (body) => client.post('/api/trips', body).then((r) => r.data);

export const updateTrip = (id, body) => client.put(`/api/trips/${id}`, body).then((r) => r.data);

export const deleteTrip = (id) => client.delete(`/api/trips/${id}`).then(() => undefined);

export const getParticipants = (id) =>
  client.get(`/api/trips/${id}/participants`).then((r) => r.data);
