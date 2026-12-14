import client from './client';

export const joinTrip = (tripId) => client.post(`/api/trips/${tripId}/join`).then((r) => r.data);

export const leaveTrip = (tripId) =>
  client.post(`/api/trips/${tripId}/leave`).then(() => undefined);

export const myRegistrations = () => client.get('/api/me/registrations').then((r) => r.data);
