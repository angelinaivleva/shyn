import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button, Field, useToast } from '../design';
import { useAuth } from '../context/AuthContext';
import { validateLogin, hasErrors } from '../features/validation';
import { errorMessage, toFieldErrors } from '../features/errors';
import { useI18n } from '../i18n';
import useTitle from '../routes/useTitle';

export default function Login() {
  const { t } = useI18n();
  useTitle(t('auth.loginTitle'));
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const onChange = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    const clean = { email: values.email.trim(), password: values.password };
    const errs = validateLogin(clean);
    setErrors(errs);
    if (hasErrors(errs)) return;
    setBusy(true);
    try {
      const user = await login(clean.email, clean.password);
      toast.success(t('auth.welcomeBack', { name: user.displayName }));
      navigate(location.state?.from || '/trips', { replace: true });
    } catch (err) {
      setErrors(toFieldErrors(err));
      const msg = err?.response?.status === 401 ? errorMessage(err, t('auth.invalid')) : errorMessage(err);
      setFormError(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="container stack" aria-labelledby="login-title">
      <p className="mono caption">{t('auth.loginEyebrow')}</p>
      <h1 id="login-title" className="page-title">{t('auth.loginTitle')}</h1>
      <form className="form" onSubmit={onSubmit} noValidate>
        {formError && (
          <p className="status-label" role="alert">
            {formError}
          </p>
        )}
        <Field label={t('common.email')} name="email" type="email" autoComplete="email" value={values.email} onChange={onChange} error={errors.email} />
        <Field label={t('common.password')} name="password" type="password" autoComplete="current-password" value={values.password} onChange={onChange} error={errors.password} />
        <div className="row">
          <Button type="submit" loading={busy} disabled={busy}>
            {t('auth.loginTitle')}
          </Button>
          <Link to="/register">{t('auth.noAccount')}</Link>
        </div>
      </form>
    </section>
  );
}
