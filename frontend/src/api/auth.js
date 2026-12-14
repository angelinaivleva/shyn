import client from './client';

export const login = (email, password) =>
  client.post('/api/auth/login', { email, password }).then((r) => r.data);

export const register = ({ email, password, displayName }) =>
  client.post('/api/auth/register', { email, password, displayName }).then((r) => r.data);

export const me = () => client.get('/api/auth/me').then((r) => r.data);
