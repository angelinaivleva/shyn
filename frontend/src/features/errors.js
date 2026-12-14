import { getLang, translate } from '../i18n';

const m = (key) => translate(getLang(), `validation.${key}`);

/** Maps server fieldErrors [{field, message}] to {field: message}. */
export function toFieldErrors(err) {
  const list = err?.response?.data?.fieldErrors;
  if (!Array.isArray(list)) return {};
  return list.reduce((acc, { field, message }) => {
    if (field && !acc[field]) acc[field] = message;
    return acc;
  }, {});
}

/** Human-readable message for any API error. */
export function errorMessage(err, fallback = m('errorGeneric')) {
  if (!err) return fallback;
  if (!err.response) {
    return err.request ? m('errorNetwork') : err.message || fallback;
  }
  const data = err.response.data;
  if (data && typeof data.message === 'string' && data.message) return data.message;
  const status = err.response.status;
  if (status === 403) return m('errorForbidden');
  if (status === 404) return m('errorNotFound');
  return fallback;
}

export const statusOf = (err) => err?.response?.status;
